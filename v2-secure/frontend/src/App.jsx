// src/App.jsx (v2-secure)
import React from "react";
import { Routes, Route } from "react-router-dom";

import Products from "./pages/Products.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";

import NavBar from "./components/NavBar.jsx";
import Login from "./pages/Login.jsx";
import Cart from "./pages/Cart.jsx";
import Orders from "./pages/Orders.jsx";

import AdminProducts from "./pages/AdminProducts.jsx";
import AdminOrders from "./pages/AdminOrders.jsx";

import { getMe } from "./api.js";

export default function App() {
  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
  async function fetchMe() {
    try {
      const resp = await getMe();           // now already unwrapped
      if (resp && resp.username) {
        setUser(resp);
      }
    } catch (e) {
      console.warn("not logged in");
    } finally {
      setLoading(false);
    }
  }
  fetchMe();
}, []);


  function onAuth(u) {
    setUser(u || null);
  }

  if (loading) {
    return <div style={{ padding: 20 }}>Loading...</div>;
  }

  return (
    <>
      <NavBar user={user} onLogout={() => setUser(null)} />
      <div className="container" style={{ padding: 16, maxWidth: 900, margin: "0 auto" }}>
        <Routes>
          <Route path="/" element={<Products />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login onAuth={onAuth} />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<Orders />} />

          {user?.isAdmin && (
            <>
              <Route path="/admin/products" element={<AdminProducts />} />
              <Route path="/admin/orders" element={<AdminOrders />} />
            </>
          )}
        </Routes>
      </div>
    </>
  );
}
