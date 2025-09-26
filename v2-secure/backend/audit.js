// v2-secure/backend/audit.js
import { getDb } from "./db.js";
import logger from "./logger.js";

/**
 * Write a security/audit event.
 * @param {Object} evt
 *  - type: string (e.g., 'auth.login.success', 'auth.login.failure', 'admin.product.create', 'order.checkout')
 *  - userId?: number | null
 *  - ip?: string
 *  - meta?: object (safe to store; NEVER include passwords/tokens)
 */
export async function audit(evt) {
  try {
    const db = await getDb();
    await db.exec(`CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY,
      created_at TEXT DEFAULT (datetime('now')),
      type TEXT NOT NULL,
      userId INTEGER,
      ip TEXT,
      meta TEXT
    )`);
    const { type, userId = null, ip = null, meta = {} } = evt;
    await db.run(
      "INSERT INTO audit_log (type, userId, ip, meta) VALUES (?, ?, ?, ?)",
      [String(type), userId, ip, JSON.stringify(meta)]
    );
    logger.info({ msg: "audit", type, userId, ip });
  } catch (e) {
    logger.error({ msg: "audit_write_failed", error: e.message });
  }
}
