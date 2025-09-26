// backend/controllers/comments.js (secure)
import { body, validationResult } from "express-validator";
import { getDb } from "../db.js";
import DOMPurify from "isomorphic-dompurify";

export async function listComments(req, res) {
  try {
    const productId = Number.parseInt(req.params.productId, 10);
    if (Number.isNaN(productId)) return res.status(400).json({ error: "Invalid product id" });

    const db = await getDb();
    const rows = await db.all("SELECT id, productId, username, text FROM comments WHERE productId = ?", [productId]);
    // Extra defense-in-depth: sanitize before returning
    const sanitized = rows.map(r => ({ ...r, text: DOMPurify.sanitize(r.text) }));
    res.json(sanitized);
  } catch (err) {
    console.error("listComments error:", err);
    res.status(500).json({ error: "Server error" });
  }
}

export const addCommentValidators = [
  body("username").isLength({ min: 1, max: 50 }).trim().escape(),
  body("text").isLength({ min: 1, max: 1000 }).trim()
];

export async function addComment(req, res) {
  const errors = validationResult(req);
  if (!errors || !errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const productId = Number.parseInt(req.params.productId, 10);
    if (Number.isNaN(productId)) return res.status(400).json({ error: "Invalid product id" });

    const { username, text } = req.body;
    const db = await getDb();
    await db.run("INSERT INTO comments (productId, username, text) VALUES (?, ?, ?)", [productId, username, text]);
    res.json({ message: "Comment added" });
  } catch (err) {
    console.error("addComment error:", err);
    res.status(500).json({ error: "Server error" });
  }
}
