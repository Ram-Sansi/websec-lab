// src/pages/AdminOrders.jsx (v2-secure)
import React from "react";
import { adminListOrders, adminUpdateOrderStatus } from "../api.js";

const statuses = ["pending", "paid", "shipped", "cancelled"];

export default function AdminOrders() {
  const [orders, setOrders] = React.useState([]);
  const [msg, setMsg] = React.useState("");

  async function load() {
    setMsg("");
    try {
      const data = await adminListOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (e) {
      setMsg("Failed to load orders");
      setOrders([]);
    }
  }
  React.useEffect(() => { load(); }, []);

  async function setStatus(o, status) {
    setMsg("");
    const r = await adminUpdateOrderStatus(o.id, status);
    if (r?.id) load();
    else setMsg(r?.error || "Update failed");
  }

  return (
    <div className="card">
      <h2>Admin • Orders</h2>
      {msg && <div className="muted">{msg}</div>}
      {orders.length === 0 && <div className="muted">No orders</div>}
      <div style={{ display: "grid", gap: 8 }}>
        {orders.map(o => (
          <div key={o.id} style={{ border: "1px solid #ddd", padding: 8, borderRadius: 6 }}>
            <div><strong>Order #{o.id}</strong> — £{Number(o.total).toFixed(2)}</div>
            <div className="muted">{o.status} • {o.created_at}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              {statuses.map(s => (
                <button key={s} disabled={o.status === s} onClick={() => setStatus(o, s)}>{s}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
