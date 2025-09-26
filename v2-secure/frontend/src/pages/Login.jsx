// src/pages/Login.jsx (v2-secure)
import React from "react";
import { useNavigate } from "react-router-dom";
import { login, register, getMe } from "../api.js";

export default function Login({ onAuth }) {
  const nav = useNavigate();
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [mode, setMode] = React.useState("login"); // "login" or "register"
  const [error, setError] = React.useState(null);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    try {
      let resp;
      if (mode === "login") {
        resp = await login({ username, password });
      } else {
        resp = await register({ username, password });
      }

      if (resp && resp.token) {
        localStorage.setItem("ws_token", resp.token);
        const me = await getMe();
        onAuth(me);
        nav("/");
      } else if (resp.error) {
        setError(resp.error);
      } else {
        setError("Unexpected response from server");
      }
    } catch (err) {
      setError("Error: " + err.message);
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: "0 auto", padding: 20 }}>
      <h2>{mode === "login" ? "Login" : "Register"}</h2>
      <form onSubmit={submit}>
        <div style={{ marginBottom: 12 }}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
            style={{ width: "100%", padding: 8 }}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            style={{ width: "100%", padding: 8 }}
          />
        </div>
        <button type="submit" style={{ padding: "8px 16px" }}>
          {mode === "login" ? "Login" : "Register"}
        </button>
      </form>
      {error && <div style={{ color: "red", marginTop: 12 }}>{error}</div>}
      <div style={{ marginTop: 12 }}>
        {mode === "login" ? (
          <span>
            No account?{" "}
            <button type="button" onClick={() => setMode("register")}>
              Register
            </button>
          </span>
        ) : (
          <span>
            Already have an account?{" "}
            <button type="button" onClick={() => setMode("login")}>
              Login
            </button>
          </span>
        )}
      </div>
    </div>
  );
}
