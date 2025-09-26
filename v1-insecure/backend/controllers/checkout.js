// v1-insecure/backend/controllers/checkout.js
import { runQuery } from "../db.js";

// POST /api/checkout
// body: { userId, items: [{ productId, qty, price }] , total }
export async function checkout(req, res) {
  const body = req.body || {};
  const userId = body.userId;
  const items = Array.isArray(body.items) ? body.items : [];
  const total = Number(body.total || 0);

  if (!userId || items.length === 0) {
    return res.status(400).json({ error: "userId and items required" });
  }

  try {
    // insecure: trusts client total and client item prices
    const created = await runQuery(
      `INSERT INTO orders (userId, total, status, created_at) VALUES (${userId}, ${total}, 'paid', datetime('now'))`
    );

    // get last insert id — sqlite3 runQuery implementation uses db.all; we will query last row
    const last = await runQuery(`SELECT id FROM orders ORDER BY id DESC LIMIT 1`);
    const orderId = last[0]?.id;

    // insert order items trusting client prices
    for (const it of items) {
      const pid = it.productId;
      const qty = it.qty;
      const price = it.price;
      await runQuery(`INSERT INTO order_items (orderId, productId, price_each, qty) VALUES (${orderId}, ${pid}, ${price}, ${qty})`);
    }

    // optional: delete cart items of that user (insecure: trusts supplied userId)
    await runQuery(`DELETE FROM cart_items WHERE userId = ${userId}`);

    res.json({ orderId, status: "paid", total });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

// GET /api/orders?userId=1   OR  /api/orders/:id
export async function listOrders(req, res) {
  const userId = req.query.userId || req.body.userId || null;
  try {
    if (req.params.id) {
      // insecure: returns any order by id (IDOR possible)
      const rows = await runQuery(`SELECT * FROM orders WHERE id = ${req.params.id}`);
      return res.json(rows[0] || null);
    }

    if (!userId) {
      // return all orders if no userId (insecure)
      const rows = await runQuery(`SELECT * FROM orders`);
      return res.json(rows);
    }

    const rows = await runQuery(`SELECT * FROM orders WHERE userId = ${userId}`);
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
