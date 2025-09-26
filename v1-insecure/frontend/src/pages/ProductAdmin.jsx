// v1-insecure/frontend/src/pages/admin/ProductsAdmin.jsx
import React from "react";
import {
  getProducts,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  uploadImageApi,
} from "../api.js";

export default function ProductsAdmin() {
  const [items, setItems] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState(null);
  const [form, setForm] = React.useState({ id: null, name: "", price: "", description: "", image: "" });

  const isEdit = form.id != null;

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const data = await getProducts();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr("Failed to load products");
    } finally {
      setLoading(false);
    }
  }
  React.useEffect(() => { load(); }, []);

  function editRow(p) {
    setForm({
      id: p.id,
      name: p.name,
      price: String(p.price),
      description: p.description || "",
      image: p.image || "",
    });
  }
  function resetForm() {
    setForm({ id: null, name: "", price: "", description: "", image: "" });
  }

  async function onSubmit(e) {
    e.preventDefault();
    const payload = {
      name: form.name,
      price: Number(form.price),
      description: form.description,
      image: form.image || null,
    };
    try {
      if (isEdit) await adminUpdateProduct(form.id, payload);
      else await adminCreateProduct(payload);
      resetForm();
      await load();
      alert(isEdit ? "Product updated" : "Product created");
    } catch (e2) {
      alert(`Save failed: ${e2.message || e2}`);
    }
  }

  async function onDelete(id) {
    if (!confirm("Delete this product?")) return;
    try {
      await adminDeleteProduct(id);
      await load();
    } catch (e) {
      alert(`Delete failed: ${e.message || e}`);
    }
  }

  async function onPickImage(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const resp = await uploadImageApi(f); // normalize to { url }
      setForm(prev => ({ ...prev, image: resp.url }));
    } catch (err) {
      alert(`Upload failed: ${err.message || err}`);
    }
  }

  return (
    <div className="card" style={{ display:"grid", gap:16 }}>
      <h2>Admin · Products (insecure)</h2>
      <form onSubmit={onSubmit} style={{ display:"grid", gap:8 }}>
        <div style={{ display:"grid", gap:8, gridTemplateColumns:"1fr 1fr" }}>
          <label>Name<input required value={form.name} onChange={e=>setForm(f=>({...f, name:e.target.value}))} /></label>
          <label>Price (£)<input type="number" step="0.01" required value={form.price} onChange={e=>setForm(f=>({...f, price:e.target.value}))} /></label>
        </div>
        <label>Description<textarea rows={3} value={form.description} onChange={e=>setForm(f=>({...f, description:e.target.value}))} /></label>
        <div style={{ display:"flex", gap:12, alignItems:"center" }}>
          <input type="file" accept="image/*" onChange={onPickImage} />
          {form.image ? <img src={form.image} alt="preview" style={{ width:64, height:64, objectFit:"cover", borderRadius:6 }} /> : <div className="muted">No image selected</div>}
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button type="submit">{isEdit ? "Update" : "Create"}</button>
          {isEdit && <button type="button" onClick={resetForm}>Cancel</button>}
        </div>
      </form>

      <hr />

      {loading && <div>Loading…</div>}
      {err && <div style={{ color:"red" }}>{err}</div>}

      <table className="card" style={{ width:"100%", borderCollapse:"collapse" }}>
        <thead>
          <tr><th align="left">Image</th><th align="left">Name</th><th align="right">Price</th><th align="left">Desc</th><th></th></tr>
        </thead>
        <tbody>
          {items.map(p=>(
            <tr key={p.id}>
              <td>{p.image ? <img src={p.image} alt={p.name} style={{ width:48, height:48, objectFit:"cover", borderRadius:6 }} /> : "-"}</td>
              <td>{p.name}</td>
              <td align="right">£{Number(p.price).toFixed(2)}</td>
              <td>{p.description}</td>
              <td align="right">
                <button onClick={()=>editRow(p)}>Edit</button>{" "}
                <button onClick={()=>onDelete(p.id)}>Delete</button>
              </td>
            </tr>
          ))}
          {items.length===0 && !loading && <tr><td colSpan="5" className="muted">No products</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
