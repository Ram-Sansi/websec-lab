// v2-secure/backend/server.js
import express from "express";
import bodyParser from "body-parser";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

/* -------- A09: structured logging & request correlation -------- */
import logger from "./logger.js";
import { requestId, requestLogger, errorHandler } from "./middleware/logging.js";

import {
  register,
  login,
  registerValidators,
  loginValidators,
  requireAuth,
} from "./controllers/auth.js";
import {
  listProducts,
  searchProducts,
  productDetail,
  addComment,
  listComments,
} from "./controllers/products.js";
import {
  listCart,
  addToCart,
  deleteCartItem,
  addCartValidators,
} from "./controllers/cart.js";
import { checkoutValidators, checkout, listOrders } from "./controllers/checkout.js";
import {
  requireAdmin,
  listAllOrders,
  updateOrderStatus,
  createProduct,
  updateProduct,
  deleteProduct,
  productCreateValidators,
  productUpdateValidators,
  orderStatusValidators,
} from "./controllers/admin.js";
import { uploadImage, serveMedia } from "./controllers/upload.js";

const app = express();
const PORT = process.env.PORT || 4000;

/* -------------------- Global server tweaks -------------------- */
app.set("etag", false);          // avoid ETag-based timestamp disclosure
app.disable("x-powered-by");     // hide Express signature

/* -------- A09: request id + per-request structured logs -------- */
app.use(requestId());
app.use(requestLogger());

/* -------------------- Security middleware -------------------- */
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin" }, // COOP
    crossOriginEmbedderPolicy: true,                    // COEP
    crossOriginResourcePolicy: { policy: "same-origin" },
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        "default-src": ["'self'"],
        "base-uri": ["'self'"],
        "frame-ancestors": ["'self'"],
        "object-src": ["'none'"],
        "img-src": ["'self'", "data:"],
        "font-src": ["'self'", "data:"],
        "script-src": ["'self'"],
        "script-src-attr": ["'none'"],
        "style-src": ["'self'"],         // no 'unsafe-inline'
        "style-src-attr": ["'none'"],
        "connect-src": ["'self'"],
        "form-action": ["'self'"],
        "upgrade-insecure-requests": [],
      },
    },
  })
);

// Ensure nosniff on all responses (incl. static / 304)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  next();
});

// Strip Date header (quiet "Timestamp Disclosure - Unix")
app.use((req, res, next) => {
  res.removeHeader("Date");
  next();
});

// Restrictive Permissions-Policy
app.use((req, res, next) => {
  res.setHeader(
    "Permissions-Policy",
    [
      "accelerometer=()",
      "camera=()",
      "display-capture=()",
      "encrypted-media=()",
      "fullscreen=(self)",
      "geolocation=()",
      "gyroscope=()",
      "magnetometer=()",
      "microphone=()",
      "midi=()",
      "payment=()",
      "usb=()",
      "xr-spatial-tracking=()",
    ].join(", ")
  );
  next();
});

// (Optional) You can remove morgan since requestLogger already logs HTTP requests.
// app.use(morgan("combined"));

app.use(bodyParser.json());

// Optional CORS for local tools
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:3000"],
    credentials: true,
  })
);

// No-cache for all API responses
app.use("/api", (req, res, next) => {
  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});

/* -------------------- Health -------------------- */
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", version: "v2-secure" })
);

/* -------------------- Auth -------------------- */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, try later." },
});
app.post("/api/register", registerValidators, register);
app.post("/api/login", authLimiter, loginValidators, login);
app.get("/api/me", requireAuth, (req, res) => res.json({ me: req.user }));

/* -------------------- Products / Search / Comments -------------------- */
app.get("/api/products", listProducts);
app.get("/api/products/search", searchProducts);
app.get("/api/products/:id", productDetail);
app.post("/api/products/:id/comments", requireAuth, addComment);
app.get("/api/products/:id/comments", listComments);

/* -------------------- Cart -------------------- */
app.get("/api/cart", requireAuth, listCart);
app.post("/api/cart", requireAuth, addCartValidators, addToCart);
app.delete("/api/cart/:id", requireAuth, deleteCartItem);

/* -------------------- Checkout & Orders -------------------- */
app.post("/api/checkout", requireAuth, checkoutValidators, checkout);
app.get("/api/orders", requireAuth, listOrders);
app.get("/api/orders/:id", requireAuth, listOrders);

/* -------------------- Admin -------------------- */
app.get("/api/admin/orders", requireAuth, requireAdmin, listAllOrders);
app.patch("/api/admin/orders/:id", requireAuth, requireAdmin, orderStatusValidators, updateOrderStatus);
app.post("/api/admin/products", requireAuth, requireAdmin, productCreateValidators, createProduct);
app.patch("/api/admin/products/:id", requireAuth, requireAdmin, productUpdateValidators, updateProduct);
app.delete("/api/admin/products/:id", requireAuth, requireAdmin, deleteProduct);

/* -------------------- Upload / Media -------------------- */
app.post("/api/upload/image", requireAuth, requireAdmin, uploadImage);
app.use("/media", (req, res, next) => { res.setHeader("X-Content-Type-Options", "nosniff"); next(); });
app.get("/media/:id", serveMedia);

/* -------------------- Serve built frontend -------------------- */
const FRONTEND_DIR = path.join(process.cwd(), "../frontend/dist");
app.use(express.static(FRONTEND_DIR, { maxAge: "1d", index: false }));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/") || req.path.startsWith("/media/")) return next();
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

/* -------------------- Default 404 -------------------- */
app.use((_req, res) => res.status(404).json({ error: "not found" }));

/* -------- A09: centralized error handler LAST -------- */
app.use(errorHandler);

/* -------- A09: process-level crash logging -------- */
process.on("uncaughtException", (err) => {
  logger.fatal({ msg: "uncaught_exception", err: { message: err.message, stack: err.stack } });
  // Optionally: process.exit(1);
});
process.on("unhandledRejection", (reason) => {
  logger.fatal({ msg: "unhandled_rejection", reason: String(reason) });
  // Optionally: process.exit(1);
});

/* -------------------- Start -------------------- */
app.listen(PORT, () => {
  logger.info({ msg: "server_start", port: PORT });
});
