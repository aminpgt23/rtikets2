// routes/maintenance.tasks.js
// CRUD tugas maintenance bulanan + upload foto
// Akses: admin, executor, DAN user yang ada di maintenance_permitted_users

const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const db       = require('../config/db');
const auth     = require('../middleware/auth');

/* ─── multer storage ─── */
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     const dir = path.join(__dirname, '../uploads/maintenance');
//     fs.mkdirSync(dir, { recursive: true });
//     cb(null, dir);
//   },
//   filename: (req, file, cb) => {
//     const ext = path.extname(file.originalname);
//     cb(null, `mnt_${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`);
//   },
// });
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Gunakan path absolut yang sama dengan yang di-static
    const dir = path.join(__dirname, '../uploads/maintenance');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `mnt_${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error('Hanya file gambar yang diizinkan'));
  },
});
const multiUpload = upload.fields([
  { name: 'photos_before', maxCount: 10 },
  { name: 'photos_after',  maxCount: 10 },
]);

/* ─── middleware: cek apakah user boleh manage maintenance ─── */
const canManage = async (req, res, next) => {
  const role = req.user.role;
  // admin & executor langsung boleh
  if (role === 'admin' || role === 'executor') return next();
  // cek tabel permitted
  try {
    const [[row]] = await db.query(
      'SELECT id FROM maintenance_permitted_users WHERE workspace_id = ? AND user_id = ? LIMIT 1',
      [req.user.workspace_id, req.user.id]
    );
    if (row) return next();
    return res.status(403).json({ message: 'Akses ditolak. Hubungi admin untuk mendapatkan izin.' });
  } catch (e) {
    console.error('[canManage]', e);
    return res.status(500).json({ message: 'Server error' });
  }
};

/* ─── helpers ─── */
const parsePhotos = (files, field) =>
  (files?.[field] || []).map(f => `maintenance/${f.filename}`);

const safeJSON = (v) => {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  try { return JSON.parse(v); } catch { return []; }
};

/* ─── GET /api/maintenance/tasks?month_year=YYYY-MM ─── */
router.get('/', auth(), async (req, res) => {
  const { month_year } = req.query;
  if (!month_year) return res.status(400).json({ message: 'month_year wajib diisi (YYYY-MM)' });

  // validasi format YYYY-MM
  if (!/^\d{4}-\d{2}$/.test(month_year))
    return res.status(400).json({ message: 'Format month_year harus YYYY-MM' });

  try {
    const wid = req.user.workspace_id || 1;
    const [rows] = await db.query(
      `SELECT
         mt.*,
         mm.name     AS machine_name,
         mm.code     AS machine_code,
         mm.location AS machine_location,
         u.name      AS personil_name
       FROM maintenance_tasks mt
       LEFT JOIN maintenance_machines mm ON mt.machine_id = mm.id
       LEFT JOIN users u                 ON mt.personil_id = u.id
       WHERE mt.workspace_id = ?
         AND mt.month_year = ?
       ORDER BY mt.task_date DESC, mt.id DESC`,
      [wid, month_year]
    );

    const data = rows.map(r => ({
      ...r,
      photos_before: safeJSON(r.photos_before),
      photos_after:  safeJSON(r.photos_after),
    }));
    res.json(data);
  } catch (e) {
    console.error('[GET tasks]', e);
    res.status(500).json({ message: 'Server error', detail: e.message });
  }
});

/* ─── POST /api/maintenance/tasks ─── */
router.post('/', auth(), canManage, (req, res) => {
  multiUpload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });

    const {
      task_name, task_date, shift, object_task,
      personil_id, machine_id, status, jenis_tugas,
      sqmpest, action, month_year,
    } = req.body;

    if (!task_name || !task_date || !machine_id)
      return res.status(400).json({ message: 'task_name, task_date, machine_id wajib' });

    const photos_before = parsePhotos(req.files, 'photos_before');
    const photos_after  = parsePhotos(req.files, 'photos_after');
    const my = month_year || task_date.slice(0, 7);
    const wid = req.user.workspace_id || 1;

    try {
      const [result] = await db.query(
        `INSERT INTO maintenance_tasks
         (workspace_id, task_name, task_date, shift, object_task,
          personil_id, machine_id, status, jenis_tugas, sqmpest,
          action, month_year, photos_before, photos_after,
          created_by, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),NOW())`,
        [
          wid,
          task_name,
          task_date,
          shift || 'I',
          object_task || null,
          personil_id || null,
          machine_id,
          status || 'open',
          jenis_tugas || null,
          sqmpest || null,
          action || null,
          my,
          JSON.stringify(photos_before),
          JSON.stringify(photos_after),
          req.user.id,
        ]
      );
      const [[row]] = await db.query(
        `SELECT mt.*, mm.name AS machine_name, mm.code AS machine_code,
                u.name AS personil_name
         FROM maintenance_tasks mt
         LEFT JOIN maintenance_machines mm ON mt.machine_id = mm.id
         LEFT JOIN users u ON mt.personil_id = u.id
         WHERE mt.id = ?`,
        [result.insertId]
      );
      res.status(201).json({
        ...row,
        photos_before,
        photos_after,
      });
    } catch (e) {
      console.error('[POST task]', e);
      res.status(500).json({ message: 'Server error', detail: e.message });
    }
  });
});

/* ─── PUT /api/maintenance/tasks/:id ─── */
router.put('/:id', auth(), canManage, (req, res) => {
  multiUpload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });

    const {
      task_name, task_date, shift, object_task,
      personil_id, machine_id, status, jenis_tugas,
      sqmpest, action,
    } = req.body;

    const wid = req.user.workspace_id || 1;

    try {
      const [[existing]] = await db.query(
        'SELECT * FROM maintenance_tasks WHERE id = ? AND workspace_id = ?',
        [req.params.id, wid]
      );
      if (!existing) return res.status(404).json({ message: 'Tugas tidak ditemukan' });

      const newBefore  = parsePhotos(req.files, 'photos_before');
      const newAfter   = parsePhotos(req.files, 'photos_after');
      const prevBefore = safeJSON(existing.photos_before);
      const prevAfter  = safeJSON(existing.photos_after);

      const finalBefore = [...prevBefore, ...newBefore];
      const finalAfter  = [...prevAfter,  ...newAfter];

      await db.query(
        `UPDATE maintenance_tasks SET
           task_name    = COALESCE(?, task_name),
           task_date    = COALESCE(?, task_date),
           shift        = COALESCE(?, shift),
           object_task  = ?,
           personil_id  = ?,
           machine_id   = COALESCE(?, machine_id),
           status       = COALESCE(?, status),
           jenis_tugas  = ?,
           sqmpest      = ?,
           action       = ?,
           photos_before = ?,
           photos_after  = ?,
           updated_at   = NOW()
         WHERE id = ? AND workspace_id = ?`,
        [
          task_name    || null,
          task_date    || null,
          shift        || null,
          object_task  !== undefined ? (object_task  || null) : existing.object_task,
          personil_id  !== undefined ? (personil_id  || null) : existing.personil_id,
          machine_id   || null,
          status       || null,
          jenis_tugas  !== undefined ? (jenis_tugas  || null) : existing.jenis_tugas,
          sqmpest      !== undefined ? (sqmpest      || null) : existing.sqmpest,
          action       !== undefined ? (action       || null) : existing.action,
          JSON.stringify(finalBefore),
          JSON.stringify(finalAfter),
          req.params.id,
          wid,
        ]
      );
      res.json({ ok: true });
    } catch (e) {
      console.error('[PUT task]', e);
      res.status(500).json({ message: 'Server error', detail: e.message });
    }
  });
});

/* ─── DELETE /api/maintenance/tasks/:id — admin only ─── */
router.delete('/:id', auth('admin'), async (req, res) => {
  const wid = req.user.workspace_id || 1;
  try {
    const [result] = await db.query(
      'DELETE FROM maintenance_tasks WHERE id = ? AND workspace_id = ?',
      [req.params.id, wid]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ message: 'Tugas tidak ditemukan' });
    res.json({ ok: true });
  } catch (e) {
    console.error('[DELETE task]', e);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
