// backend/controllers/products.js (v2-secure, with comments + image)
import { all, run } from "../db.js";
import createDOMPurify from "isomorphic-dompurify";
const DOMPurify = createDOMPurify();

/* Products */

export async function listProducts(_req, res) {
  try {
    const rows = await all(
      "SELECT id, name, price, description, image FROM products ORDER BY id ASC"
    );
    res.json(rows);
  } catch (e) {
    console.error("listProducts error:", e);
    res.status(500).json({ error: "server error" });
  }
}

export async function searchProducts(req, res) {
  try {
    const q = String(req.query.q || "");
    const kw = `%${q}%`;
    const rows = await all(
      `SELECT id, name, price, description, image
       FROM products
       WHERE name LIKE ? OR description LIKE ?
       ORDER BY id ASC`,
      [kw, kw]
    );
    res.json(rows);
  } catch (e) {
    console.error("searchProducts error:", e);
    res.status(500).json({ error: "server error" });
  }
}

export async function productDetail(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: "invalid id" });
    const rows = await all(
      "SELECT id, name, price, description, image FROM products WHERE id = ?",
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "not found" });
    res.json(rows[0]);
  } catch (e) {
    console.error("productDetail error:", e);
    res.status(500).json({ error: "server error" });
  }
}

/* Comments */

export async function listComments(req, res) {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId)) return res.status(400).json({ error: "invalid id" });
    const rows = await all(
      `SELECT id, productId, username, text
       FROM comments
       WHERE productId = ?
       ORDER BY id DESC`,
      [productId]
    );
    res.json(rows);
  } catch (e) {
    console.error("listComments error:", e);
    res.status(500).json({ error: "server error" });
  }
}

export async function addComment(req, res) {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId)) return res.status(400).json({ error: "invalid id" });

    const raw = (req.body?.text ?? "").toString();
    if (!raw.trim()) return res.status(400).json({ error: "text required" });

    // strip all tags; output-encoding also happens on the client naturally
    const clean = DOMPurify.sanitize(raw, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();
    const username = req.user?.username || "user";

    await run(
      "INSERT INTO comments (productId, username, text) VALUES (?, ?, ?)",
      [productId, username, clean]
    );

    const rows = await all(
      `SELECT id, productId, username, text
       FROM comments
       WHERE productId = ?
       ORDER BY id DESC`,
      [productId]
    );
    res.json(rows);
  } catch (e) {
    console.error("addComment error:", e);
    res.status(500).json({ error: "server error" });
  }
}
