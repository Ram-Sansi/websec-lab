// v1-insecure/frontend/src/pages/admin/OrdersAdmin.jsx
import React from "react";
import { adminListOrders, adminUpdateOrderStatus } from "../api.js";
const STATUS = ["pending", "paid", "shipped", "cancelled"];

export default function OrdersAdmin() {
  const [rows, setRows] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState(null);

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const data = await adminListOrders();
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }
  React.useEffect(() => { load(); }, []);

  async function changeStatus(id, status) {
    try {
      await adminUpdateOrderStatus(id, status);
      await load();
    } catch (e) {
      alert(`Update failed: ${e.message || e}`);
    }
  }

  return (
    <div className="card" style={{ display:"grid", gap:16 }}>
      <h2>Admin · Orders (insecure)</h2>
      {loading && <div>Loading…</div>}
      {err && <div style={{ color:"red" }}>{err}</div>}
      <table className="card" style={{ width:"100%", borderCollapse:"collapse" }}>
        <thead>
          <tr><th align="left">#</th><th align="left">User</th><th align="right">Total</th><th align="left">Status</th><th align="left">Created</th><th></th></tr>
        </thead>
        <tbody>
          {rows.map(o=>(
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>{o.userId}</td>
              <td align="right">£{Number(o.total).toFixed(2)}</td>
              <td>{o.status}</td>
              <td>{o.created_at}</td>
              <td>
                <select value={o.status} onChange={e=>changeStatus(o.id, e.target.value)}>
                  {STATUS.map(s=><option key={s} value={s}>{s}</option>)}
                </select>
              </td>
            </tr>
          ))}
          {rows.length===0 && !loading && <tr><td colSpan="6" className="muted">No orders</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
