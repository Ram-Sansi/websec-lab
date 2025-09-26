// src/pages/Cart.jsx (v1-insecure frontend)
// Uses userId in body (insecure). Checkout trusts client-supplied prices & total.
import React, { useEffect, useState } from "react";
import { getCart, deleteCartItemApi, checkoutApiFromCartItems } from "../api.js";
import { useNavigate } from "react-router-dom";

export default function Cart() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const nav = useNavigate();

  async function load() {
    setLoading(true);
    try {
      const data = await getCart();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setMsg("Error loading cart");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function remove(id) {
    try {
      await deleteCartItemApi(id);
      load();
    } catch (e) {
      console.error(e);
    }
  }

  async function doCheckout() {
    try {
      const res = await checkoutApiFromCartItems(items);
      setMsg(JSON.stringify(res, null, 2));
      nav("/orders");
    } catch (e) {
      setMsg("Checkout failed: " + e.message);
    }
  }

  if (loading) return <div className="card">Loading...</div>;
  if (items.length === 0) return <div className="card">Your cart is empty.</div>;

  const total = items.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0);

  return (
    <div className="card">
      <h2>Your Cart (v1-insecure)</h2>
      <div style={{ display: "grid", gap: 8 }}>
        {items.map(i => (
          <div key={i.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 600 }}>{i.name}</div>
              <div className="muted">£{Number(i.price).toFixed(2)} • qty {i.qty}</div>
            </div>
            <div>
              <button onClick={() => remove(i.id)}>Remove</button>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12 }}>
        <strong>Total (client-controlled): £{Number(total).toFixed(2)}</strong>
      </div>

      <div style={{ marginTop: 12 }}>
        <button onClick={doCheckout}>Checkout (insecure)</button>
      </div>

      {msg && <pre style={{ whiteSpace: "pre-wrap", marginTop: 12 }}>{msg}</pre>}
    </div>
  );
}
