// src/pages/Products.jsx (v2-secure, with image + robust search + absolute media URLs)
import React from "react";
import { Link } from "react-router-dom";
import { getProducts, searchProducts, absMedia } from "../api.js";

export default function Products() {
  const [items, setItems] = React.useState([]);
  const [q, setQ] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState(null);

  async function loadAll() {
    setLoading(true);
    setErr(null);
    try {
      const data = await getProducts();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr("Failed to load products");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => { loadAll(); }, []);

  async function doSearch(e) {
    e?.preventDefault();
    if (!q.trim()) return loadAll(); // empty search -> show all
    setLoading(true);
    setErr(null);
    try {
      const data = await searchProducts(q.trim());
      setItems(Array.isArray(data) ? data : []);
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
          placeholder="Search products… (safe in v2)"
          value={q}
          onChange={e => setQ(e.target.value)}
          style={{ flex: 1 }}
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
      {!loading && items.length === 0 && <div className="muted">No products found.</div>}

      <div style={{ display: "grid", gap: 12 }}>
        {items.map(p => (
          <Link
            key={p.id}
            to={`/product/${p.id}`}
            className="card"
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              {p.image ? (
                <img
                  src={absMedia(p.image)}
                  alt={p.name}
                  style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 8, background: "#f0f3f8" }}
                />
              ) : (
                <div style={{ width: 96, height: 96, borderRadius: 8, background: "#f0f3f8" }} />
              )}
              <div>
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div className="muted">£{Number(p.price).toFixed(2)}</div>
                {p.description ? (
                  <div style={{ marginTop: 6, opacity: 0.8 }}>
                    {String(p.description).slice(0, 120)}
                    {String(p.description).length > 120 ? "…" : ""}
                  </div>
                ) : null}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
