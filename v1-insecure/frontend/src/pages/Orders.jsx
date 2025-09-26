// src/pages/Orders.jsx (v1-insecure frontend)
// v1 backend may return all orders (insecure) and allows IDOR.
// This page shows orders returned by the backend (no auth required).
import React, { useEffect, useState } from "react";
import { getOrders, getOrder } from "../api.js";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState("");

  async function load() {
    setMsg("");
    try {
      const data = await getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (e) {
      setMsg("Failed to load orders: " + (e.message || e));
      setOrders([]);
    }
  }

  useEffect(() => { load(); }, []);

  async function show(id) {
    setMsg("");
    try {
      const o = await getOrder(id);
      setSelected(o);
    } catch (e) {
      setMsg("Failed to fetch order: " + (e.message || e));
    }
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="card">
        <h2>Orders (v1-insecure)</h2>
        {msg && <div className="muted">{msg}</div>}
        {orders.length === 0 && <div className="muted">No orders found.</div>}
        <div style={{ display: "grid", gap: 8 }}>
          {orders.map(o => (
            <div key={o.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
              <div>
                <div><strong>Order #{o.id}</strong> • £{Number(o.total || 0).toFixed(2)}</div>
                <div className="muted">{o.status} • {o.created_at}</div>
              </div>
              <div>
                <button onClick={() => show(o.id)}>View</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <div className="card">
          <h3>Order #{selected.id || selected.order?.id}</h3>
          <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(selected, null, 2)}</pre>
          <button onClick={() => setSelected(null)}>Close</button>
        </div>
      )}
    </div>
  );
}
