// seed-standalone.mjs  (no imports from your project; runs on its own)
import sqlite3 from "sqlite3";

const db = new sqlite3.Database("./shop.db");

function run(sql) {
  return new Promise((resolve, reject) => {
    db.run(sql, (err) => (err ? reject(err) : resolve()));
  });
}

async function main() {
  console.log("[seed-standalone] creating tables in ./shop.db ...");

  await run("DROP TABLE IF EXISTS users");
  await run("DROP TABLE IF EXISTS products");
  await run("DROP TABLE IF EXISTS comments");
  await run("DROP TABLE IF EXISTS cart_items");
  await run("DROP TABLE IF EXISTS orders");
  await run("DROP TABLE IF EXISTS order_items");

  await run(`CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE,
    password TEXT,
    isAdmin INTEGER
  )`);
  await run(`CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    name TEXT,
    price REAL,
    description TEXT
  )`);
  await run(`CREATE TABLE comments (
    id INTEGER PRIMARY KEY,
    productId INTEGER,
    username TEXT,
    text TEXT
  )`);
  await run(`CREATE TABLE cart_items (
    id INTEGER PRIMARY KEY,
    userId INTEGER,
    productId INTEGER,
    qty INTEGER
  )`);
  await run(`CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    userId INTEGER,
    total REAL,
    status TEXT,
    created_at TEXT
  )`);
  await run(`CREATE TABLE order_items (
    id INTEGER PRIMARY KEY,
    orderId INTEGER,
    productId INTEGER,
    price_each REAL,
    qty INTEGER
  )`);

  // seed rows
  await run(`INSERT INTO users (username,password,isAdmin) VALUES ('admin','admin123',1)`);
  await run(`INSERT INTO users (username,password,isAdmin) VALUES ('alice','password',0)`);

  await run(`INSERT INTO products (name,price,description) VALUES ('Laptop',999.0,'A high-performance laptop')`);
  await run(`INSERT INTO products (name,price,description) VALUES ('Smartphone',599.0,'Latest smartphone')`);
  await run(`INSERT INTO products (name,price,description) VALUES ('Headphones',199.0,'Noise-cancelling headphones')`);
  await run(`INSERT INTO products (name,price,description) VALUES ('Tablet',399.0,'Lightweight tablet')`);

  await run(`INSERT INTO comments (productId,username,text)
             VALUES (1,'attacker','<script>alert("XSS: v1")</script>')`);

  console.log("[seed-standalone] done.");
  db.close();
}

main().catch((e) => { console.error(e); db.close(); process.exit(1); });
