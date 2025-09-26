// src/App.jsx (v1-insecure)
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import NavBar from "./components/NavBar.jsx";

import Products from "./pages/Products.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import Login from "./pages/Login.jsx";
import Cart from "./pages/Cart.jsx";
import Orders from "./pages/Orders.jsx";

// Insecure admin pages (no auth guard)
import ProductsAdmin from "./pages/ProductAdmin.jsx";
import OrdersAdmin from "./pages/OrdersAdmin.jsx";

export default function App() {
  return (
    <>
      <NavBar />
      <div className="container" style={{ padding: 16, maxWidth: 900, margin: "0 auto" }}>
        <Routes>
          <Route path="/" element={<Products />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<Orders />} />

          {/* Admin (insecure: no guard) */}
          <Route path="/admin/products" element={<ProductsAdmin />} />
          <Route path="/admin/orders" element={<OrdersAdmin />} />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </>
  );
}
