// v1-insecure/backend/controllers/admin.js
import { runQuery } from "../db.js";

// --------- tiny helpers (still insecure by design) ---------
const q = (v) => String(v ?? "").replace(/'/g, "''"); // naive escape to avoid syntax errors only
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

// ----- ORDERS -----

// GET /api/admin/orders  (insecure: lists all)
export async function listAllOrders(_req, res) {
  try {
    const rows = await runQuery("SELECT * FROM orders ORDER BY created_at DESC");
    return res.json(rows);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "server error" });
  }
}

// PATCH /api/admin/orders/:id  body: { status }
export async function updateOrderStatus(req, res) {
  const id = req.params.id;
  const { status } = req.body || {};
  try {
    await runQuery(`UPDATE orders SET status='${q(status)}' WHERE id=${num(id)}`);
    const rows = await runQuery(`SELECT * FROM orders WHERE id=${num(id)}`);
    return res.json(rows[0] || { id: num(id), status });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "server error" });
  }
}

// ----- PRODUCTS -----

// POST /api/admin/products  body: { name, price, description, image? }
export async function createProduct(req, res) {
  const { name, price, description, image } = req.body || {};
  try {
    await runQuery(
      `INSERT INTO products (name, price, description, image)
       VALUES ('${q(name)}', ${num(price)}, '${q(description || "")}', ${
         image ? `'${q(image)}'` : "NULL"
       })`
    );
    // return created row
    const rows = await runQuery("SELECT * FROM products WHERE id = last_insert_rowid()");
    return res.json(rows[0] || null);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "server error" });
  }
}

// PATCH /api/admin/products/:id  body: { name?, price?, description?, image? }
export async function updateProduct(req, res) {
  const id = req.params.id;
  const { name, price, description, image } = req.body || {};
  try {
    const existing = await runQuery(`SELECT * FROM products WHERE id=${num(id)}`);
    const cur = existing[0];
    if (!cur) return res.status(404).json({ error: "not found" });

    const newName = name != null ? String(name) : cur.name;
    const newPrice = price != null ? num(price, cur.price) : cur.price;
    const newDesc = description != null ? String(description) : cur.description;
    const newImage = image !== undefined ? image : cur.image; // allow null to clear

    await runQuery(
      `UPDATE products
         SET name='${q(newName)}',
             price=${num(newPrice)},
             description='${q(newDesc || "")}',
             image=${newImage != null ? `'${q(newImage)}'` : "NULL"}
       WHERE id=${num(id)}`
    );

    const rows = await runQuery(`SELECT * FROM products WHERE id=${num(id)}`);
    return res.json(rows[0] || null);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "server error" });
  }
}

// DELETE /api/admin/products/:id
export async function deleteProduct(req, res) {
  const id = req.params.id;
  try {
    await runQuery(`DELETE FROM products WHERE id=${num(id)}`);
    return res.json({ deleted: num(id) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "server error" });
  }
}
