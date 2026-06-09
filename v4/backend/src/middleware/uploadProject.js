/**
 * uploadProject.js
 * ─────────────────
 * Multer middleware khusus untuk Project Tasking.
 * Menyimpan file ke uploads/project/
 * Mendukung: jpg, jpeg, png, gif, webp, pdf, doc, docx, xlsx, zip
 */

const multer = require('multer');
const path   = require('path');
const fs     = require('fs');

const UPLOAD_DIR = path.join(__dirname, '../uploads/project');

// Pastikan folder ada
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
const ALL_EXTS   = [...IMAGE_EXTS, '.pdf', '.doc', '.docx', '.xlsx', '.zip', '.rar', '.txt'];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename:    (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = `proj_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALL_EXTS.includes(ext)) return cb(null, true);
  cb(new Error(`Tipe file tidak diizinkan: ${ext}`));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

// Support untuk single & multiple file upload
// Usage:
//   - upload.single('fieldname')        — 1 file
//   - upload.fields([...])              — multiple files
module.exports = upload;
module.exports.UPLOAD_DIR = UPLOAD_DIR;
module.exports.IMAGE_EXTS = IMAGE_EXTS;

// Export helper untuk multiple files
module.exports.fieldsBeforeAfter = upload.fields([
  { name: 'before_file', maxCount: 1 },
  { name: 'after_file', maxCount: 1 },
]);