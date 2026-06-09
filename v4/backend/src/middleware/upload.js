const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Pastikan folder uploads/maintenance ADA
const uploadDir = path.join(__dirname, '../uploads/maintenance');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir); // HARUS SAMA dengan folder static
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = 'att_' + Date.now() + '_' + Math.round(Math.random() * 1E5);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  }
});

const upload = multer({ storage });
module.exports = upload;

// const multer = require('multer');
// const path   = require('path');
// const fs     = require('fs');

// const uploadDir = path.join(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads');
// if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// const storage = multer.diskStorage({
//   destination: (_req, _file, cb) => cb(null, uploadDir),
//   filename:    (_req, file, cb) => {
//     const ext  = path.extname(file.originalname).toLowerCase();
//     const name = `att_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`;
//     cb(null, name);
//   },
// });

// const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.doc', '.docx', '.xlsx', '.zip', '.rar', '.txt'];
// const fileFilter = (_req, file, cb) => {
//   const ext = path.extname(file.originalname).toLowerCase();
//   allowed.includes(ext) ? cb(null, true) : cb(new Error('File type not allowed'));
// };

// const upload = multer({
//   storage,
//   fileFilter,
//   limits: { fileSize: (parseInt(process.env.MAX_UPLOAD_MB) || 10) * 1024 * 1024 },
// });

// module.exports = upload;
