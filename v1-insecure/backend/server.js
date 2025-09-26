// v1-insecure/backend/server.js
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import path from "node:path";
import morgan from "morgan";

// controllers (insecure versions)
import { register, login, requireAuth } from "./controllers/auth.js";
import {
  listProducts,
  searchProducts,
  productDetail,
  addComment,
  listComments,
} from "./controllers/products.js";
import { listCart, addToCart, deleteCartItem } from "./controllers/cart.js";
import { checkout, listOrders } from "./controllers/checkout.js";
import {
  listAllOrders,
  updateOrderStatus,
  createProduct,
  updateProduct,
  deleteProduct,
} from "./controllers/admin.js";
import { uploadImage, listUploads } from "./controllers/upload.js";

const app = express();
const PORT = 4000;

// ---- Insecure defaults (on purpose for v1) ----
app.disable("x-powered-by");           // keep minimal change; still insecure overall
app.use(morgan("dev"));
app.use(cors());                       // DANGEROUS: allow all origins
app.use(bodyParser.json());

// Serve user uploads directly (no checks) - insecure by design
app.use("/uploads", express.static(path.resolve("./uploads")));

// Health
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", version: "v1-insecure" })
);

// Auth (insecure)
app.post("/api/register", register);
app.post("/api/login", login);
app.get("/api/me", requireAuth, (req, res) => res.json({ me: req.user }));

// Products / search / comments (insecure)
app.get("/api/products", listProducts);
app.get("/api/products/search", searchProducts);
app.get("/api/products/:id", productDetail);
app.post("/api/products/:id/comments", addComment);
app.get("/api/products/:id/comments", listComments);

// Cart (insecure)
app.get("/api/cart", listCart);
app.post("/api/cart", addToCart);
app.delete("/api/cart/:id", deleteCartItem);

// Checkout & orders (insecure)
app.post("/api/checkout", checkout);
app.get("/api/orders", listOrders);
app.get("/api/orders/:id", listOrders);

// Admin (insecure)
app.get("/api/admin/orders", listAllOrders);
app.patch("/api/admin/orders/:id", updateOrderStatus);
app.post("/api/admin/products", createProduct);
app.patch("/api/admin/products/:id", updateProduct);
app.delete("/api/admin/products/:id", deleteProduct);

// Upload (insecure)
app.post("/api/upload/image", uploadImage);
app.get("/api/uploads", listUploads);

// ----------------- Serve built frontend (INTENTIONALLY LAX) -----------------
const FRONTEND_DIR = path.join(process.cwd(), "../frontend/dist");

// Long cache, ETag enabled, no security headers here by design
app.use(
  express.static(FRONTEND_DIR, {
    index: false,
    etag: true,
    maxAge: "7d", // let ZAP flag storable/cacheable content
  })
);

// Optional simple robots/sitemap to give ZAP more surface (still insecure)
app.get("/robots.txt", (_req, res) => {
  res.type("text/plain").send("User-agent: *\nDisallow:\nSitemap: /sitemap.xml\n");
});
app.get("/sitemap.xml", (_req, res) => {
  res.type("application/xml").send(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>http://localhost:${PORT}/</loc></url>
  <url><loc>http://localhost:${PORT}/products</loc></url>
</urlset>`
  );
});

// React Router fallback for non-API routes (same origin)
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) return next();
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

// Default 404 (API or unmatched)
app.use((_req, res) => res.status(404).json({ error: "not found" }));

app.listen(PORT, () =>
  console.log(`v1-insecure backend running at http://localhost:${PORT}`)
);
