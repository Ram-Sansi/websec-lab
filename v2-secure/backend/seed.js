// v2-secure/backend/seed.js
import { getDb } from "./db.js";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
dotenv.config();

const rounds = parseInt(process.env.BCRYPT_ROUNDS || "12", 10);

async function seed() {
  const db = await getDb();

  // Drop existing
  await db.exec("DROP TABLE IF EXISTS users");
  await db.exec("DROP TABLE IF EXISTS products");
  await db.exec("DROP TABLE IF EXISTS comments");
  await db.exec("DROP TABLE IF EXISTS cart_items");
  await db.exec("DROP TABLE IF EXISTS orders");
  await db.exec("DROP TABLE IF EXISTS order_items");

  // Create tables
  await db.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      username TEXT UNIQUE,
      password TEXT,
      isAdmin INTEGER
    )
  `);

  await db.exec(`
    CREATE TABLE products (
      id INTEGER PRIMARY KEY,
      name TEXT,
      price REAL,
      description TEXT
    )
  `);

  await db.exec(`
    CREATE TABLE comments (
      id INTEGER PRIMARY KEY,
      productId INTEGER,
      username TEXT,
      text TEXT
    )
  `);

  await db.exec(`
    CREATE TABLE cart_items (
      id INTEGER PRIMARY KEY,
      userId INTEGER,
      productId INTEGER,
      qty INTEGER
    )
  `);

  await db.exec(`
    CREATE TABLE orders (
      id INTEGER PRIMARY KEY,
      userId INTEGER,
      total REAL,
      status TEXT,
      created_at TEXT
    )
  `);

  await db.exec(`
    CREATE TABLE order_items (
      id INTEGER PRIMARY KEY,
      orderId INTEGER,
      productId INTEGER,
      price_each REAL,
      qty INTEGER
    )
  `);

  // Seed users (HASHED)
  const adminHash = await bcrypt.hash("admin123", rounds);
  const aliceHash = await bcrypt.hash("password", rounds);
  await db.run("INSERT INTO users (username,password,isAdmin) VALUES (?,?,?)", ["admin", adminHash, 1]);
  await db.run("INSERT INTO users (username,password,isAdmin) VALUES (?,?,?)", ["alice", aliceHash, 0]);

  // Seed products
  await db.run("INSERT INTO products (name, price, description) VALUES (?,?,?)", ["Laptop", 999.0, "A high-performance laptop"]);
  await db.run("INSERT INTO products (name, price, description) VALUES (?,?,?)", ["Smartphone", 599.0, "Latest smartphone"]);
  await db.run("INSERT INTO products (name, price, description) VALUES (?,?,?)", ["Headphones", 199.0, "Noise-cancelling headphones"]);
  await db.run("INSERT INTO products (name, price, description) VALUES (?,?,?)", ["Tablet", 399.0, "Lightweight tablet"]);

  // Example comment (should be neutralised in v2 UI)
  await db.run("INSERT INTO comments (productId, username, text) VALUES (?,?,?)", [1, "attacker", '<script>alert("XSS: v2 should not run")</script>']);

  console.log("v2: Database seeded (with cart + orders, secure).");
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
