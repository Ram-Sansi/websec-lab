// v2-secure/backend/controllers/cart.js
import { body, validationResult } from "express-validator";
import { getDb } from "../db.js";

// Validators
export const addCartValidators = [
  body("productId").isInt({ min: 1 }),
  body("qty").isInt({ min: 1, max: 10 }) // clamp qty
];

// GET /api/cart   (auth required)
export async function listCart(req, res) {
  try {
    const db = await getDb();
    const rows = await db.all(
      `SELECT ci.id, ci.userId, ci.productId, ci.qty, p.name, p.price
       FROM cart_items ci JOIN products p ON p.id = ci.productId
       WHERE ci.userId = ?`,
      [req.user.id]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

// POST /api/cart  { productId, qty }  (auth required)
export async function addToCart(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { productId, qty } = req.body;
  try {
    const db = await getDb();

    // verify product exists (avoid orphans)
    const product = await db.get("SELECT id FROM products WHERE id = ?", [productId]);
    if (!product) return res.status(404).json({ error: "product not found" });

    // upsert: if item already in cart, update qty; else insert
    const existing = await db.get(
      "SELECT id, qty FROM cart_items WHERE userId = ? AND productId = ?",
      [req.user.id, productId]
    );
    if (existing) {
      await db.run("UPDATE cart_items SET qty = ? WHERE id = ?", [qty, existing.id]);
    } else {
      await db.run("INSERT INTO cart_items (userId, productId, qty) VALUES (?, ?, ?)", [req.user.id, productId, qty]);
    }

    res.json({ message: "added/updated" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

// DELETE /api/cart/:id  (auth + ownership check)
export async function deleteCartItem(req, res) {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ error: "invalid id" });

  try {
    const db = await getDb();
    const item = await db.get("SELECT id, userId FROM cart_items WHERE id = ?", [id]);
    if (!item) return res.status(404).json({ error: "not found" });
    if (item.userId !== req.user.id) return res.status(403).json({ error: "forbidden" });

    await db.run("DELETE FROM cart_items WHERE id = ?", [id]);
    res.json({ message: "deleted" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
