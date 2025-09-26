// v1-insecure/controllers/products.js
// NOTE: deliberately insecure (string interpolation, SQLi prone) for v1 demo.

import { runQuery } from "../db.js";
import _ from "lodash"; // deliberately-old lodash used to demonstrate A06 (vulnerable/outdated dependency)

// List all products (now includes image)
export async function listProducts(_req, res) {
  try {
    const rows = await runQuery(
      "SELECT id, name, price, description, image FROM products ORDER BY id ASC"
    );
    // dummy use of lodash so the package is referenced in runtime (deep clone)
    const cloned = _.cloneDeep(rows);
    res.json(cloned);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

// Vulnerable search (SQLi), but include image in results
export async function searchProducts(req, res) {
  const q = (req.query.q || "").toString();
  try {
    const rows = await runQuery(
      `SELECT id, name, price, description, image
         FROM products
        WHERE name LIKE '%${q}%'
           OR description LIKE '%${q}%'
        ORDER BY id ASC`
    );
    // demonstrate lodash usage (harmless)
    const cloned = _.cloneDeep(rows);
    res.json(cloned);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

// Detail (include image)
export async function productDetail(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await runQuery(
      `SELECT id, name, price, description, image
         FROM products
        WHERE id = ${id}`
    );
    // small lodash usage for consistency
    const item = rows[0] ? _.cloneDeep(rows[0]) : null;
    res.json(item || null);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

// Comments remain unchanged (insecure)
export async function listComments(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await runQuery(
      `SELECT id, productId, username, text
         FROM comments
        WHERE productId = ${id}
        ORDER BY id ASC`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

export async function addComment(req, res) {
  const id = Number(req.params.id);
  const { username = "guest", text = "" } = req.body || {};
  try {
    await runQuery(
      `INSERT INTO comments (productId, username, text)
       VALUES (${id}, '${username}', '${text}')`
    );
    const rows = await runQuery(
      `SELECT id, productId, username, text
         FROM comments
        WHERE productId = ${id}
        ORDER BY id DESC
        LIMIT 1`
    );
    res.json(rows[0] || { ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
