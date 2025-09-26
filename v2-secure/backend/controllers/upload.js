// v2-secure/backend/controllers/upload.js
import fs from "fs";
import path from "node:path";
import multer from "multer";
import crypto from "crypto";
import mime from "mime-types";

// Secure upload directory (outside public web root)
const UPLOAD_DIR = path.resolve("./uploads_secure");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Random, safe filename generator
function randomName(originalExt) {
  const rand = crypto.randomBytes(16).toString("hex");
  const ext = (originalExt || "").toLowerCase().replace(/[^.\w-]/g, "");
  return `${rand}${ext}`;
}

// Multer storage with constraints
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    cb(null, randomName(ext));
  },
});

function fileFilter(_req, file, cb) {
  // images only
  if (file?.mimetype?.startsWith("image/")) return cb(null, true);
  return cb(new Error("Only image files allowed"), false);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
});

// POST /api/upload/image   (use with auth+admin guards in server.js)
export const uploadImage = [
  (req, res, next) => {
    // wrap multer to produce JSON errors instead of HTML
    upload.single("file")(req, res, (err) => {
      if (!err) return next();
      const msg =
        err?.message === "File too large"
          ? "File too large (max 2MB)"
          : err?.message || "Upload failed";
      return res.status(400).json({ error: msg });
    });
  },
  async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "file required" });
    // Respond with a canonical URL that the frontend can persist
    return res.json({
      id: req.file.filename,
      url: `/media/${req.file.filename}`,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  },
];

// GET /media/:id  (serve only known file from secure directory)
export async function serveMedia(req, res) {
  const id = String(req.params.id || "");

  // basic traversal guard
  if (!id || id.includes("/") || id.includes("\\") || id.includes("..")) {
    return res.status(400).json({ error: "invalid id" });
  }

  const filePath = path.join(UPLOAD_DIR, id);
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return res.status(404).json({ error: "not found" });
  } catch {
    return res.status(404).json({ error: "not found" });
  }

  const ctype = mime.lookup(filePath) || "application/octet-stream";
  res.setHeader("Content-Type", ctype);
  // Allow images to be embedded from the Vite origin
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  // Optional: short cache for dev
  res.setHeader("Cache-Control", "public, max-age=60");
  return res.sendFile(filePath);
}
