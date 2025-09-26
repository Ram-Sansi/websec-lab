// src/pages/Cart.jsx (v2-secure)
import React from "react";
import { getCart, deleteCartItemApi, checkoutApi } from "../api.js";

export default function Cart() {
  const [items, setItems] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [message, setMessage] = React.useState(null);

  async function load() {
    setLoading(true);
    try {
      const data = await getCart();
      setItems(data || []);
    } catch (err) {
      setError("Failed to load cart: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    load();
  }, []);

  async function removeItem(id) {
    try {
      await deleteCartItemApi(id);
      load();
    } catch (err) {
      setError("Failed to delete item: " + err.message);
    }
  }

  async function checkout() {
    try {
      setError(null);
      setMessage(null);
      const result = await checkoutApi(items.map(i => ({ productId: i.productId, qty: i.qty })));
      if (result && result.id) {
        setMessage("Checkout successful. Order ID: " + result.id);
        setItems([]);
      } else if (result.error) {
        setError(result.error);
      } else {
        setError("Unexpected response from server");
      }
    } catch (err) {
      setError("Checkout failed: " + err.message);
    }
  }

  if (loading) return <div style={{ padding: 20 }}>Loading cart...</div>;

  return (
    <div>
      <h2>Cart</h2>
      {items.length === 0 && <p>Your cart is empty.</p>}
      <ul>
        {items.map(item => (
          <li key={item.id} style={{ marginBottom: 8 }}>
            {item.name} – {item.qty} × ${item.price}
            <button onClick={() => removeItem(item.id)} style={{ marginLeft: 8 }}>Remove</button>
          </li>
        ))}
      </ul>
      {items.length > 0 && (
        <div>
          <button onClick={checkout}>Checkout</button>
        </div>
      )}
      {message && <div style={{ color: "green", marginTop: 12 }}>{message}</div>}
      {error && <div style={{ color: "red", marginTop: 12 }}>{error}</div>}
    </div>
  );
}
