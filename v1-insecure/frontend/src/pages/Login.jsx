// src/pages/Login.jsx (v1-insecure)
// Simple login/register; stores a cosmetic user flag for navbar.

import React, { useState } from "react";
import { login, register } from "../api.js";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const nav = useNavigate();

  async function doRegister() {
    try {
      const r = await register({ username, password });
      setMsg(typeof r === "object" ? JSON.stringify(r) : String(r));
      return true;
    } catch (e) {
      // show clearer server message if we can
      const text = e?.message || String(e);
      setMsg(text.includes("409") ? "Username already exists" : `Error: ${text}`);
      return false;
    }
  }

  async function doLogin() {
    const L = await login({ username, password });
    if (L?.token) {
      localStorage.setItem("ws_token", L.token);
      // cosmetic "logged in" flag for navbar only (v1 remains insecure)
      localStorage.setItem("ws_user", JSON.stringify({ username }));
    }
    return true;
  }

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    try {
      if (mode === "register") {
        const ok = await doRegister();
        if (!ok) return; // stay on page and show message
      }
      await doLogin();
      nav("/");
    } catch (err) {
      setMsg("Error: " + (err?.message || JSON.stringify(err)));
    }
  }

  return (
    <div style={{ padding: 20, maxWidth: 600, margin: "24px auto" }}>
      <h2>{mode === "login" ? "Login" : "Register"}</h2>
      <form onSubmit={submit} style={{ display: "grid", gap: 8 }}>
        <input
          placeholder="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoFocus
        />
        <input
          placeholder="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit">{mode === "login" ? "Login" : "Register"}</button>
          <button
            type="button"
            onClick={() => {
              setMsg("");
              setMode(mode === "login" ? "register" : "login");
            }}
          >
            {mode === "login" ? "Switch to Register" : "Switch to Login"}
          </button>
        </div>
        {msg && <pre style={{ whiteSpace: "pre-wrap", color: msg.startsWith("Error") ? "red" : "inherit" }}>{msg}</pre>}
      </form>
    </div>
  );
}
