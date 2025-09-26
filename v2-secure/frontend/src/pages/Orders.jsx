// src/pages/Orders.jsx (v2-secure)
import React from "react";
import { getOrders, getOrder } from "../api.js";

export default function Orders() {
  const [orders, setOrders] = React.useState([]);
  const [selected, setSelected] = React.useState(null);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    getOrders()
      .then(data => setOrders(Array.isArray(data) ? data : []))
      .catch(err => setError("Failed to load orders: " + err.message));
  }, []);

  async function viewOrder(id) {
    try {
      setError(null);
      const o = await getOrder(id);
      setSelected(o);
    } catch (err) {
      setError("Failed to fetch order: " + err.message);
    }
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <h2>My Orders</h2>
      {error && <div style={{ color: "red" }}>{error}</div>}
      {orders.length === 0 && <div>No orders yet.</div>}
      <div style={{ display: "grid", gap: 8 }}>
        {orders.map(o => (
          <div key={o.id} style={{ border: "1px solid #ddd", padding: 8, borderRadius: 6, display: "flex", justifyContent: "space-between" }}>
            <div>
              <div><strong>Order #{o.id}</strong> — £{Number(o.total).toFixed(2)}</div>
              <div style={{ opacity: 0.7 }}>{o.status} • {o.created_at}</div>
            </div>
            <div>
              <button onClick={() => viewOrder(o.id)}>View</button>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div style={{ border: "1px solid #ddd", padding: 8, borderRadius: 6 }}>
          <h3>Order #{selected.id || selected.order?.id}</h3>
          <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(selected, null, 2)}</pre>
          <button onClick={() => setSelected(null)}>Close</button>
        </div>
      )}
    </div>
  );
}
