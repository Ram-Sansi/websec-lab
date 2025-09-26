// migrate-add-product-image.mjs
import { run } from "./db.js";

try {
  await run(`ALTER TABLE products ADD COLUMN image TEXT`);
  console.log("OK: added products.image");
} catch (e) {
  if (String(e.message).includes("duplicate column name")) {
    console.log("products.image already exists, skipping.");
  } else {
    console.error(e);
    process.exit(1);
  }
}
process.exit(0);
