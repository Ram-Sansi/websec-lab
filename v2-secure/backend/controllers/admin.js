// v2-secure/backend/controllers/admin.js
import { all, run } from "../db.js";
import { body, validationResult, param } from "express-validator";

/* A09: structured logging + audit trail */
import logger from "../logger.js";
import { audit } from "../audit.js";

// ---------- Middleware ----------
export function requireAdmin(req, res, next) {
  if (!req.user || !req.user.isAdmin) {
    // A09: audit forbidden admin access
    audit({
      type: "authz.forbidden",
      userId: req.user?.id ?? null,
      ip: req.ip,
      meta: { path: req.path, method: req.method }
    }).catch(() => {});
    return res.status(403).json({ error: "forbidden" });
  }
  next();
}

// ---------- Validators ----------
export const productCreateValidators = [
  body("name").isString().trim().isLength({ min: 2, max: 120 }),
  body("price").isFloat({ min: 0 }),
  body("description").optional({ nullable: true }).isString().trim().isLength({ max: 1000 }),
  body("image").optional({ nullable: true }).isString().trim().isLength({ max: 300 }), // URL like /media/...
];

export const productUpdateValidators = [
  param("id").isInt({ min: 1 }),
  body("name").optional().isString().trim().isLength({ min: 2, max: 120 }),
  body("price").optional().isFloat({ min: 0 }),
  body("description").optional({ nullable: true }).isString().trim().isLength({ max: 1000 }),
  body("image").optional({ nullable: true }).isString().trim().isLength({ max: 300 }),
];

export const orderStatusValidators = [
  param("id").isInt({ min: 1 }),
  body("status").isIn(["pending", "paid", "shipped", "cancelled"]),
];

// ---------- Orders ----------

// GET /api/admin/orders (admin only)
export async function listAllOrders(req, res) {
  try {
    const rows = await all(
      "SELECT id, userId, total, status, created_at FROM orders ORDER BY created_at DESC"
    );
    // A09: audit read access to all orders (high-value read)
    audit({
      type: "admin.orders.list",
      userId: req.user.id,
      ip: req.ip,
      meta: { count: rows.length }
    }).catch(() => {});
    res.json(rows);
  } catch (e) {
    logger.error({ msg: "listAllOrders_error", err: e.message });
    res.status(500).json({ error: "server error" });
  }
}

// PATCH /api/admin/orders/:id  body: { status }
export async function updateOrderStatus(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ error: "invalid input", details: errors.array() });

  const id = Number(req.params.id);
  const { status } = req.body;

  try {
    const existing = await all("SELECT * FROM orders WHERE id = ?", [id]);
    if (existing.length === 0) return res.status(404).json({ error: "not found" });

    await run("UPDATE orders SET status = ? WHERE id = ?", [status, id]);
    const updated = (await all("SELECT * FROM orders WHERE id = ?", [id]))[0];

    // A09: audit order status change
    audit({
      type: "admin.order.status",
      userId: req.user.id,
      ip: req.ip,
      meta: { orderId: id, status }
    }).catch(() => {});
    logger.info({ msg: "order_status_updated", adminId: req.user.id, orderId: id, status });

    res.json(updated);
  } catch (e) {
    logger.error({ msg: "updateOrderStatus_error", err: e.message, orderId: id });
    res.status(500).json({ error: "server error" });
  }
}

// ---------- Products ----------

// POST /api/admin/products  body: { name, price, description?, image? }
export async function createProduct(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ error: "invalid input", details: errors.array() });

  const { name, price, description, image } = req.body;

  try {
    const ins = await run(
      "INSERT INTO products (name, price, description, image) VALUES (?, ?, ?, ?)",
      [name, Number(price), description || "", image || null]
    );
    const created = (await all("SELECT * FROM products WHERE id = ?", [ins.lastID]))[0];

    // A09: audit product create
    audit({
      type: "admin.product.create",
      userId: req.user.id,
      ip: req.ip,
      meta: { productId: created.id, name }
    }).catch(() => {});
    logger.info({ msg: "product_created", adminId: req.user.id, productId: created.id });

    res.status(201).json(created);
  } catch (e) {
    logger.error({ msg: "createProduct_error", err: e.message, name });
    res.status(500).json({ error: "server error" });
  }
}

// PATCH /api/admin/products/:id  body: { name?, price?, description?, image? }
export async function updateProduct(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ error: "invalid input", details: errors.array() });

  const id = Number(req.params.id);
  const { name, price, description, image } = req.body;

  try {
    const rows = await all("SELECT * FROM products WHERE id = ?", [id]);
    if (rows.length === 0) return res.status(404).json({ error: "not found" });
    const existing = rows[0];

    const newName = name ?? existing.name;
    const newPrice = price != null ? Number(price) : Number(existing.price);
    const newDesc = description ?? existing.description;
    const newImage = image !== undefined ? image || null : existing.image || null;

    await run(
      "UPDATE products SET name = ?, price = ?, description = ?, image = ? WHERE id = ?",
      [newName, newPrice, newDesc, newImage, id]
    );

    const updated = (await all("SELECT * FROM products WHERE id = ?", [id]))[0];

    // A09: audit product update
    audit({
      type: "admin.product.update",
      userId: req.user.id,
      ip: req.ip,
      meta: { productId: id }
    }).catch(() => {});
    logger.info({ msg: "product_updated", adminId: req.user.id, productId: id });

    res.json(updated);
  } catch (e) {
    logger.error({ msg: "updateProduct_error", err: e.message, productId: id });
    res.status(500).json({ error: "server error" });
  }
}

// DELETE /api/admin/products/:id
export async function deleteProduct(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "invalid id" });

  try {
    const rows = await all("SELECT id FROM products WHERE id = ?", [id]);
    if (rows.length === 0) return res.status(404).json({ error: "not found" });

    await run("DELETE FROM products WHERE id = ?", [id]);

    // A09: audit product delete
    audit({
      type: "admin.product.delete",
      userId: req.user.id,
      ip: req.ip,
      meta: { productId: id }
    }).catch(() => {});
    logger.info({ msg: "product_deleted", adminId: req.user.id, productId: id });

    res.json({ ok: true, deleted: id });
  } catch (e) {
    logger.error({ msg: "deleteProduct_error", err: e.message, productId: id });
    res.status(500).json({ error: "server error" });
  }
}
