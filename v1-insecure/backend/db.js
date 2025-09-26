// v1-insecure/backend/db.js (ESM)
import sqlite3 from "sqlite3";

console.log("[db] opening ./shop.db from", process.cwd());
const db = new sqlite3.Database("./shop.db"); // file in backend folder

export function runQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

export default db;
