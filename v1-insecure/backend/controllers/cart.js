// v1-insecure/backend/controllers/cart.js
import { runQuery } from "../db.js";

// GET /api/cart?userId=1
export async function listCart(req, res) {
  const userId = req.query.userId || (req.body && req.body.userId) || 1; // insecure default
  try {
    const rows = await runQuery(
      `SELECT ci.id, ci.userId, ci.productId, ci.qty, p.name, p.price
       FROM cart_items ci JOIN products p ON p.id = ci.productId
       WHERE ci.userId = ${userId}`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

// POST /api/cart  { userId, productId, qty }
export async function addToCart(req, res) {
  const { userId, productId, qty } = req.body || {};
  if (!userId || !productId || qty == null) return res.status(400).json({ error: "userId, productId, qty required" });

  try {
    // insecure: trusts client qty (could be negative), and string concat (SQLi risk)
    await runQuery(
      `INSERT INTO cart_items (userId, productId, qty)
       VALUES (${userId}, ${productId}, ${qty})`
    );
    res.json({ message: "added (insecure)" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

// DELETE /api/cart/:id
export async function deleteCartItem(req, res) {
  const id = req.params.id;
  try {
    // insecure: no ownership check; any user can delete any item by id
    await runQuery(`DELETE FROM cart_items WHERE id = ${id}`);
    res.json({ message: "deleted (insecure)" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
