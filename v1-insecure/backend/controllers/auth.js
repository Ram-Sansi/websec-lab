// v1-insecure/controllers/auth.js
import jwt from "jsonwebtoken";
import { runQuery } from "../db.js";

const SECRET = "insecuresecret"; // intentionally weak for v1
const LONG_EXP = "30d";

// NOTE: This remains intentionally vulnerable to SQLi for v1.
// We only improve error handling so duplicates don't show as 500.
export async function register(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: "username & password required" });
  }

  try {
    await runQuery(
      `INSERT INTO users (username, password, isAdmin) VALUES ('${username}','${password}',0)`
    );
    return res.json({ message: "registered (insecure)" });
  } catch (e) {
    // sqlite duplicate username -> UNIQUE constraint failure
    const msg = String(e && e.message ? e.message : e || "");
    if (
      (e && e.code === "SQLITE_CONSTRAINT") ||
      msg.includes("UNIQUE constraint failed") ||
      msg.toLowerCase().includes("unique")
    ) {
      return res.status(409).json({ error: "username already exists" });
    }
    console.error(e);
    return res.status(500).json({ error: "server error" });
  }
}

export async function login(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: "username & password required" });
  }

  try {
    const rows = await runQuery(
      `SELECT id,username,isAdmin FROM users WHERE username='${username}' AND password='${password}'`
    );
    if (!rows || rows.length === 0) {
      return res.status(401).json({ error: "invalid credentials" });
    }
    const user = rows[0];
    const token = jwt.sign(
      { id: user.id, username: user.username, isAdmin: user.isAdmin },
      SECRET,
      { expiresIn: LONG_EXP }
    );
    return res.json({ token });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "server error" });
  }
}

// v1 "auth": keep it minimal; endpoints mostly don't require auth anyway.
export function requireAuth(req, res, next) {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;
  if (!token) return res.status(401).json({ error: "missing token" });

  try {
    req.user = jwt.verify(token, SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: "invalid token" });
  }
}
