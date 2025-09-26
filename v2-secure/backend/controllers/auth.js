// v2-secure/backend/controllers/auth.js
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { body, validationResult } from "express-validator";
import { all, run } from "../db.js";

/* A09: structured logging + audit trail */
import logger from "../logger.js";
import { audit } from "../audit.js";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "dev-change-me";
const ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || "12", 10);

// ---------- Validators ----------
export const registerValidators = [
  body("username").isString().trim().isLength({ min: 3, max: 50 }),
  body("password").isString().isLength({ min: 6, max: 200 }),
];

export const loginValidators = [
  body("username").isString().trim().isLength({ min: 3, max: 50 }),
  body("password").isString().isLength({ min: 6, max: 200 }),
];

// ---------- Auth middleware ----------
export function requireAuth(req, res, next) {
  try {
    const hdr = req.headers.authorization || "";
    const [, token] = hdr.split(" ");
    if (!token) {
      // A09: log/audit missing token
      (async () => {
        try {
          await audit({ type: "auth.token.missing", userId: null, ip: req.ip, meta: { path: req.path } });
        } catch {}
      })();
      return res.status(401).json({ error: "unauthorized" });
    }
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { username: payload.username, isAdmin: !!payload.isAdmin, id: payload.id };
    return next();
  } catch (e) {
    // A09: log/audit invalid/expired token
    logger.warn({ msg: "auth_token_invalid", ip: req.ip, path: req.path, err: e.message });
    (async () => {
      try {
        await audit({ type: "auth.token.invalid", userId: null, ip: req.ip, meta: { path: req.path } });
      } catch {}
    })();
    return res.status(401).json({ error: "unauthorized" });
  }
}

// ---------- Controllers ----------
export async function register(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.debug({ msg: "register_validation_error", ip: req.ip, details: errors.array() });
    return res.status(400).json({ error: "invalid input", details: errors.array() });
  }

  const { username, password } = req.body || {};
  try {
    const exists = await all("SELECT id FROM users WHERE username = ?", [username]);
    if (exists.length > 0) {
      // A09: audit registration conflict (no password logged)
      try { await audit({ type: "auth.register.conflict", userId: null, ip: req.ip, meta: { username } }); } catch {}
      return res.status(400).json({ error: "Username already taken" });
    }

    const hash = await bcrypt.hash(password, ROUNDS);
    const r = await run("INSERT INTO users (username, password, isAdmin) VALUES (?, ?, 0)", [username, hash]);

    const token = jwt.sign({ id: r.lastID, username, isAdmin: false }, JWT_SECRET, { expiresIn: "1h" });

    // A09: audit successful registration
    try { await audit({ type: "auth.register", userId: r.lastID, ip: req.ip, meta: { username } }); } catch {}
    logger.info({ msg: "register_success", userId: r.lastID, ip: req.ip });

    return res.json({ token });
  } catch (err) {
    logger.error({ msg: "register_error", ip: req.ip, err: err.message });
    return res.status(500).json({ error: "server error" });
  }
}

export async function login(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.debug({ msg: "login_validation_error", ip: req.ip, details: errors.array() });
    return res.status(400).json({ error: "invalid input", details: errors.array() });
  }

  const { username, password } = req.body || {};
  try {
    const rows = await all("SELECT id, username, password, isAdmin FROM users WHERE username = ?", [username]);

    // Unknown user -> generic failure + audit with userId:null
    if (rows.length === 0) {
      try { await audit({ type: "auth.login.failure", userId: null, ip: req.ip, meta: { username, reason: "no_user" } }); } catch {}
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password);

    // Bad password -> generic failure + audit with userId:null (don't confirm account existence via userId)
    if (!ok) {
      try { await audit({ type: "auth.login.failure", userId: null, ip: req.ip, meta: { username, reason: "bad_password" } }); } catch {}
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, isAdmin: !!user.isAdmin },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    // A09: audit successful login
    try { await audit({ type: "auth.login.success", userId: user.id, ip: req.ip, meta: { username } }); } catch {}
    logger.info({ msg: "login_success", userId: user.id, ip: req.ip });

    return res.json({ token });
  } catch (err) {
    logger.error({ msg: "login_error", ip: req.ip, err: err.message });
    return res.status(500).json({ error: "server error" });
  }
}

// optional helper for /api/me
export function me(req, res) {
  if (!req.user) return res.status(401).json({ error: "unauthorized" });
  return res.json({ username: req.user.username, isAdmin: !!req.user.isAdmin, id: req.user.id });
}
