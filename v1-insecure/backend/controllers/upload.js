// v1-insecure/backend/controllers/upload.js
// Intentionally insecure upload handler (accepts any file, no size/type checks, web-exposed).
import fs from "fs";
import path from "node:path";
import multer from "multer";

// Ensure uploads directory exists (relative to process cwd)
const UPLOAD_DIR = path.resolve("./uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Insecure: keep original filename (sanitised a bit), store directly under /uploads
function safeName(original) {
  // crude normalisation (still not safe against collisions / traversal in v1)
  return String(original).replace(/[^\w.\-]/g, "_");
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const name = `${Date.now()}-${safeName(file.originalname)}`;
    cb(null, name);
  }
});

// Insecure: no fileFilter, no size limits
const upload = multer({ storage });

// POST /api/upload/image  (form-data; field name: file)
export const uploadImage = [
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "file required" });

      // Expose via /uploads/<filename> (static route will be added in server.js)
      const relPath = `/uploads/${req.file.filename}`;
      return res.json({
        path: relPath,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype
      });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: "server error" });
    }
  }
];

// (Optional) GET helper that lists files — insecure, directory disclosure
export async function listUploads(_req, res) {
  try {
    const files = fs.readdirSync(UPLOAD_DIR);
    res.json(files);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
