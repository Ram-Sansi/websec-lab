// src/components/NavBar.jsx (v2-secure frontend)
import React from "react";
import { Link, useNavigate } from "react-router-dom";

export default function NavBar({ user, onLogout }) {
  const nav = useNavigate();

  function logout() {
    localStorage.removeItem("ws_token");
    onLogout?.();
    nav("/login");
  }

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 12,
      background: "#0b426b",
      color: "white"
    }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Link to="/" style={{ color: "white", textDecoration: "none", fontWeight: 700 }}>
          WebSec Lab
        </Link>
        <Link to="/" style={{ color: "white", textDecoration: "none" }}>Products</Link>
        <Link to="/cart" style={{ color: "white", textDecoration: "none" }}>Cart</Link>
        <Link to="/orders" style={{ color: "white", textDecoration: "none" }}>Orders</Link>
        {user?.isAdmin ? (
          <>
            <Link to="/admin/products" style={{ color: "white", textDecoration: "none" }}>Admin Products</Link>
            <Link to="/admin/orders" style={{ color: "white", textDecoration: "none" }}>Admin Orders</Link>
          </>
        ) : null}
      </div>
      <div>
        {user ? (
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ opacity: 0.9 }}>Hello, {user.username}</span>
            <button onClick={logout} style={{ marginLeft: 8 }}>Logout</button>
          </span>
        ) : (
          <Link to="/login" style={{ color: "white", textDecoration: "none" }}>Login</Link>
        )}
      </div>
    </div>
  );
}
