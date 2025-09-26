// v1-insecure/frontend/src/pages/Products.jsx
import React, { useEffect, useState } from "react";
import { getProducts, searchProducts } from "../api.js";
import { Link } from "react-router-dom";

const origin =
  (typeof window !== "undefined" && window.location.origin) ||
  "http://localhost:4000";

// Normalize any image value to a displayable URL
function imgSrc(val) {
  if (!val) return null;
  const s = String(val);
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  if (s.startsWith("/")) return `${origin}${s}`; // e.g. /uploads/abc.png
  // bare filename -> assume uploads
  return `${origin}/uploads/${s}`;
}

export default function Products() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  async function loadAll() {
    setLoading(true);
    setErr(null);
    try {
      const rows = await getProducts();
      setItems(Array.isArray(rows) ? rows : []);
    } catch (e) {
      setErr("Failed to load products");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function doSearch(e) {
    e.preventDefault();
    if (!q.trim()) return loadAll(); // empty -> all
    setLoading(true);
    setErr(null);
    try {
      const rows = await searchProducts(q);
      setItems(Array.isArray(rows) ? rows : []);
    } catch (e) {
      setErr("Search failed");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2>Products</h2>

      <form onSubmit={doSearch} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input
          placeholder="Search (vulnerable to SQL injection in v1)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit">Search</button>
        {q && (
          <button type="button" onClick={() => { setQ(""); loadAll(); }}>
            Clear
          </button>
        )}
      </form>

      {loading && <div>Loading…</div>}
      {err && <div style={{ color: "red" }}>{err}</div>}
      {!loading && !err && items.length === 0 && (
        <div className="muted">No products found.</div>
      )}

      <div className="grid" style={{ display: "grid", gap: 12 }}>
        {items.map((p) => {
          const src = imgSrc(p.image);
          return (
            <Link
              key={p.id}
              to={`/product/${p.id}`}
              className="card"
              style={{ textDecoration: "none", color: "inherit" }}
            >
              {src ? (
                <img
                  src={src}
                  alt={p.name}
                  style={{
                    width: "100%",
                    height: 140,
                    objectFit: "cover",
                    borderRadius: 8,
                    marginBottom: 8,
                    background: "#f0f3f8",
                  }}
                />
              ) : (
                <div
                  style={{
                    height: 140,
                    borderRadius: 8,
                    marginBottom: 8,
                    background: "#f0f3f8",
                  }}
                />
              )}
              <div style={{ fontWeight: 600 }}>{p.name}</div>
              <div className="muted">£{Number(p.price).toFixed(2)}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
