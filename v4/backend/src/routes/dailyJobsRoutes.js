/**
 * routes/dailyJobs.js
 * ──────────────────────────────────────────────────────────
 * Mount di app.js / index.js:
 *   const dailyJobsRouter = require('./routes/dailyJobs');
 *   app.use('/api/daily-jobs', dailyJobsRouter);
 */

const express = require('express');
const router  = express.Router();
const path    = require('path');
const fs      = require('fs');
const multer  = require('multer');
const auth    = require('../middleware/auth');
const ctrl    = require('../controllers/dailyJobsController');

/* ── Multer upload untuk lampiran daily jobs ── */
const UPLOAD_DIR = path.join(__dirname, '../uploads/dailyjobs');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename:    (_req, file,  cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    cb(null, `dj_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const ok = ['.jpg','.jpeg','.png','.gif','.webp','.pdf','.doc','.docx','.xlsx','.txt']
      .includes(path.extname(file.originalname).toLowerCase());
    ok ? cb(null, true) : cb(new Error('Tipe file tidak diizinkan'));
  },
});

/* ═══════════════════════════════════════════════════════════
   DEPARTMENTS
═══════════════════════════════════════════════════════════ */
router.get   ('/departments',              auth(),         ctrl.listDepts);
router.post  ('/departments',              auth('admin'),  ctrl.createDept);
router.put   ('/departments/:id',          auth('admin'),  ctrl.updateDept);
router.delete('/departments/:id',          auth('admin'),  ctrl.deleteDept);

router.get   ('/departments/:deptId/members',            auth(),        ctrl.getDeptMembers);
router.post  ('/departments/:deptId/members',            auth('admin'), ctrl.upsertDeptMember);
router.put   ('/departments/:deptId/members/:userId',    auth('admin'), ctrl.upsertDeptMember);
router.delete('/departments/:deptId/members/:userId',    auth('admin'), ctrl.removeDeptMember);

/* ═══════════════════════════════════════════════════════════
   USER MANAGEMENT (untuk admin setting roles)
═══════════════════════════════════════════════════════════ */
router.get('/users',              auth('admin'), ctrl.listAllUsers);
router.get('/users/:userId/roles', auth('admin'), ctrl.getUserDeptRoles);

/* ═══════════════════════════════════════════════════════════
   SUMMARY & MONITORING
═══════════════════════════════════════════════════════════ */
router.get('/summary', auth(), ctrl.getSummary);
router.get('/export',  auth(), ctrl.exportCSV);

/* ═══════════════════════════════════════════════════════════
   DAILY JOBS CRUD
═══════════════════════════════════════════════════════════ */
router.get   ('/',    auth(), ctrl.listJobs);
router.post  ('/',    auth(), ctrl.createJob);
router.get   ('/:id', auth(), ctrl.getJob);
router.put   ('/:id', auth(), ctrl.updateJob);
router.delete('/:id', auth(), ctrl.deleteJob);

/* ── Status actions ── */
router.post('/:id/action/:action', auth(), ctrl.actionJob);
// action: submit | recall | review | approve | reject

/* ═══════════════════════════════════════════════════════════
   CHECKLIST ITEMS
═══════════════════════════════════════════════════════════ */
router.put   ('/:id/items',          auth(), ctrl.setItems);
router.patch ('/items/:itemId/toggle', auth(), ctrl.toggleItem);

/* ═══════════════════════════════════════════════════════════
   ATTACHMENTS
═══════════════════════════════════════════════════════════ */
router.post  ('/:id/attachments',     auth(), upload.single('file'), ctrl.addAttachment);
router.delete('/attachments/:attId',  auth(), ctrl.deleteAttachment);

/* ── Serve file static ── */
router.get('/file/:filename', (req, res) => {
  const fp = path.join(UPLOAD_DIR, req.params.filename);
  if (!fs.existsSync(fp)) return res.status(404).json({ message: 'File tidak ditemukan' });
  res.sendFile(fp);
});

/* ═══════════════════════════════════════════════════════════
   COMMENTS
═══════════════════════════════════════════════════════════ */
router.post  ('/:id/comments',    auth(), ctrl.addComment);
router.delete('/comments/:cid',   auth(), ctrl.deleteComment);

module.exports = router;