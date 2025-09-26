// v2-secure/backend/controllers/checkout.js
import { all, run } from "../db.js";
import { body, validationResult } from "express-validator";

/* A09: structured logging + audit trail */
import logger from "../logger.js";
import { audit } from "../audit.js";

// Validate payload: items: [{ productId, qty }]
export const checkoutValidators = [
  body("items").isArray({ min: 1 }),
  body("items.*.productId").isInt({ min: 1 }),
  body("items.*.qty").isInt({ min: 1, max: 20 }),
];

// POST /api/checkout  (auth required)
export async function checkout(req, res) {
  if (!req.user?.id) {
    audit({ type: "order.checkout.unauth", userId: null, ip: req.ip }).catch(() => {});
    return res.status(401).json({ error: "unauthorized" });
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.debug({ msg: "checkout_validation_error", userId: req.user.id, ip: req.ip, details: errors.array() });
    audit({ type: "order.checkout.invalid", userId: req.user.id, ip: req.ip, meta: { reason: "validation" } }).catch(() => {});
    return res.status(400).json({ error: "invalid input", details: errors.array() });
  }

  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const clientTotal = typeof req.body.total === "number" ? Number(req.body.total) : null;

  try {
    // Re-fetch prices server-side to prevent client tampering
    const productIds = [...new Set(items.map(i => Number(i.productId)))].filter(n => Number.isInteger(n) && n > 0);
    if (productIds.length === 0) {
      audit({ type: "order.checkout.invalid", userId: req.user.id, ip: req.ip, meta: { reason: "no_items" } }).catch(() => {});
      return res.status(400).json({ error: "no items" });
    }

    const placeholders = productIds.map(() => "?").join(",");
    const products = await all(
      `SELECT id, name, price FROM products WHERE id IN (${placeholders})`,
      productIds
    );

    const priceById = new Map(products.map(p => [Number(p.id), Number(p.price)]));

    // Compute total safely
    let total = 0;
    for (const i of items) {
      const pid = Number(i.productId);
      const qty = Number(i.qty);
      const price = priceById.get(pid);

      if (!price) {
        logger.warn({ msg: "checkout_invalid_product", userId: req.user.id, ip: req.ip, productId: pid });
        audit({ type: "order.checkout.invalid", userId: req.user.id, ip: req.ip, meta: { reason: "invalid_product", productId: pid } }).catch(() => {});
        return res.status(400).json({ error: `invalid productId: ${pid}` });
      }
      if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
        logger.warn({ msg: "checkout_invalid_qty", userId: req.user.id, ip: req.ip, productId: pid, qty });
        audit({ type: "order.checkout.invalid", userId: req.user.id, ip: req.ip, meta: { reason: "invalid_qty", productId: pid, qty } }).catch(() => {});
        return res.status(400).json({ error: `invalid qty for productId: ${pid}` });
      }
      total += price * qty;
    }
    total = Number(total.toFixed(2));

    // Optional: detect client tampering attempts (clientTotal != server total)
    if (clientTotal != null && clientTotal !== total) {
      logger.warn({ msg: "checkout_client_total_mismatch", userId: req.user.id, ip: req.ip, clientTotal, serverTotal: total });
      audit({
        type: "order.checkout.mismatch",
        userId: req.user.id,
        ip: req.ip,
        meta: { clientTotal, serverTotal: total }
      }).catch(() => {});
      // We still proceed using server-computed total.
    }

    // Create order
    const now = new Date().toISOString();
    const insOrder = await run(
      `INSERT INTO orders (userId, total, status, created_at) VALUES (?, ?, ?, ?)`,
      [req.user.id, total, "pending", now]
    );
    const orderId = insOrder.lastID;

    // Insert order items
    for (const i of items) {
      const pid = Number(i.productId);
      const qty = Number(i.qty);
      const priceEach = priceById.get(pid);
      await run(
        `INSERT INTO order_items (orderId, productId, price_each, qty) VALUES (?, ?, ?, ?)`,
        [orderId, pid, priceEach, qty]
      );
    }

    // Optionally clear cart for this user
    await run(`DELETE FROM cart_items WHERE userId = ?`, [req.user.id]);

    // A09: audit successful checkout
    audit({
      type: "order.checkout",
      userId: req.user.id,
      ip: req.ip,
      meta: {
        orderId,
        items: items.length,
        total
      }
    }).catch(() => {});
    logger.info({ msg: "checkout_success", userId: req.user.id, orderId, total });

    return res.json({ id: orderId, total, status: "pending" });
  } catch (err) {
    logger.error({ msg: "checkout_error", userId: req.user?.id, ip: req.ip, err: err.message });
    audit({ type: "order.checkout.error", userId: req.user?.id ?? null, ip: req.ip }).catch(() => {});
    return res.status(500).json({ error: "server error" });
  }
}

// GET /api/orders and /api/orders/:id  (auth required)
export async function listOrders(req, res) {
  if (!req.user?.id) {
    audit({ type: "orders.list.unauth", userId: null, ip: req.ip }).catch(() => {});
    return res.status(401).json({ error: "unauthorized" });
  }

  try {
    const idParam = req.params?.id ? Number(req.params.id) : null;

    if (idParam) {
      const rows = await all(`SELECT * FROM orders WHERE id = ? AND userId = ?`, [idParam, req.user.id]);
      if (rows.length === 0) {
        // Attempt to access another user's order or non-existent
        audit({
          type: "orders.read.forbidden_or_missing",
          userId: req.user.id,
          ip: req.ip,
          meta: { orderId: idParam }
        }).catch(() => {});
        return res.status(404).json({ error: "not found" });
      }

      const items = await all(
        `SELECT oi.productId, p.name, oi.price_each as price, oi.qty
         FROM order_items oi
         JOIN products p ON p.id = oi.productId
         WHERE oi.orderId = ?`,
        [idParam]
      );

      audit({
        type: "orders.read.single",
        userId: req.user.id,
        ip: req.ip,
        meta: { orderId: idParam, items: items.length }
      }).catch(() => {});
      logger.info({ msg: "orders_read_single", userId: req.user.id, orderId: idParam });

      return res.json({ ...rows[0], items });
    }

    const orders = await all(
      `SELECT id, total, status, created_at FROM orders WHERE userId = ? ORDER BY id DESC`,
      [req.user.id]
    );

    audit({
      type: "orders.read.list",
      userId: req.user.id,
      ip: req.ip,
      meta: { count: orders.length }
    }).catch(() => {});
    logger.info({ msg: "orders_read_list", userId: req.user.id, count: orders.length });

    return res.json(orders);
  } catch (err) {
    logger.error({ msg: "listOrders_error", userId: req.user?.id, ip: req.ip, err: err.message });
    audit({ type: "orders.read.error", userId: req.user?.id ?? null, ip: req.ip }).catch(() => {});
    return res.status(500).json({ error: "server error" });
  }
}
