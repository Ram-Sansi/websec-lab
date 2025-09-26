import sqlite3 from "sqlite3";
import { open } from "sqlite";

let db;

export async function getDb() {
  if (!db) {
    db = await open({
      filename: "./shop.db",
      driver: sqlite3.Database
    });
  }
  return db;
}

// helper for convenience
export async function all(sql, params = []) {
  const d = await getDb();
  return d.all(sql, params);
}

export async function run(sql, params = []) {
  const d = await getDb();
  return d.run(sql, params);
}
