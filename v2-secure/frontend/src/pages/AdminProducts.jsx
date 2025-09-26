import React from "react";
import { getProducts, adminCreateProduct, adminUpdateProduct, adminDeleteProduct, uploadImage } from "../api.js";

export default function AdminProducts() {
  const [products, setProducts] = React.useState([]);
  const [form, setForm] = React.useState({ name: "", price: "", description: "", image: "" });
  const [editingId, setEditingId] = React.useState(null);
  const [msg, setMsg] = React.useState("");

  async function load() {
    try { setProducts(await getProducts()); } catch { setProducts([]); }
  }
  React.useEffect(() => { load(); }, []);

  async function onFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg("Uploading image…");
    const res = await uploadImage(file);
    if (res?.url) {
      setForm(f => ({ ...f, image: res.url }));
      setMsg("Image uploaded.");
    } else {
      setMsg(res?.error || "Upload failed");
    }
  }

  async function create(e) {
    e.preventDefault();
    setMsg("");
    const payload = { ...form, price: Number(form.price || 0) };
    const r = await adminCreateProduct(payload);
    if (r?.id) { setForm({ name: "", price: "", description: "", image: "" }); load(); }
    else setMsg(r?.error || "Failed to create");
  }

  function startEdit(p) {
    setEditingId(p.id);
    setForm({ name: p.name, price: p.price, description: p.description, image: p.image || "" });
  }

  async function saveEdit() {
    const r = await adminUpdateProduct(editingId, { 
      name: form.name, 
      price: Number(form.price || 0), 
      description: form.description,
      image: form.image || ""
    });
    if (r?.id) { setEditingId(null); setForm({ name: "", price: "", description: "", image: "" }); load(); }
    else setMsg(r?.error || "Failed to update");
  }

  async function del(id) {
    const r = await adminDeleteProduct(id);
    if (r?.ok) load();
    else setMsg(r?.error || "Delete failed");
  }

  return (
    <div className="card">
      <h2>Admin • Products</h2>

      <form onSubmit={create} style={{ display: "grid", gap: 8, marginBottom: 16 }}>
        <input placeholder="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        <input placeholder="Price" type="number" step="0.01" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
        <textarea placeholder="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
        <div style={{ display: "grid", gap: 6 }}>
          <input type="file" accept="image/*" onChange={onFileChange} />
          {form.image ? <img alt="preview" src={form.image} style={{ maxWidth: 200, borderRadius: 6 }} /> : null}
        </div>
        <button type="submit">Create Product</button>
        {msg && <div className="muted">{msg}</div>}
      </form>

      <div style={{ display: "grid", gap: 8 }}>
        {products.map(p => (
          <div key={p.id} style={{ border: "1px solid #ddd", padding: 8, borderRadius: 6 }}>
            {editingId === p.id ? (
              <>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                <input type="number" step="0.01" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
                  <input type="file" accept="image/*" onChange={onFileChange} />
                  {form.image ? <img alt="preview" src={form.image} style={{ maxWidth: 200, borderRadius: 6 }} /> : null}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button type="button" onClick={saveEdit}>Save</button>
                  <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 600 }}>{p.name} — £{Number(p.price).toFixed(2)}</div>
                {p.image ? <img alt={p.name} src={p.image} style={{ maxWidth: 240, borderRadius: 6, margin: "6px 0" }} /> : null}
                <div className="muted">{p.description}</div>
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button type="button" onClick={() => startEdit(p)}>Edit</button>
                  <button type="button" onClick={() => del(p.id)}>Delete</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
