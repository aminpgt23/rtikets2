/**
 * dailyJobsController.js
 * ─────────────────────────────────────────────────────────────
 * Role hierarchy (daily_job_role di tabel user_departments):
 *   admin          → lihat semua dept, CRUD penuh, manage roles
 *   priority_access → lihat semua dept (read-only lintas dept)
 *   supervisor     → lihat semua staff di dept sendiri, review/approve
 *   staff          → CRUD job milik sendiri di dept sendiri
 *   viewer         → baca saja di dept sendiri
 *
 * System role 'admin' di tabel users otomatis dapat daily_job_role=admin.
 */

const db   = require('../config/db');
const path = require('path');
const fs   = require('fs');

/* ── helpers ─────────────────────────────────────────────── */

const STATUS_FLOW = { draft:0, submitted:1, reviewed:2, approved:3, rejected:1 };
const PRI_COLOR   = { critical:'#FF3B30', high:'#FF9500', medium:'#FFCC00', low:'#34C759' };

/** Ambil membership user di sebuah dept */
async function getUDept(userId, deptId) {
  const [[row]] = await db.query(
    'SELECT * FROM user_departments WHERE user_id=? AND dept_id=?',
    [userId, deptId]
  );
  return row || null;
}

/**
 * Resolve effective daily_job_role.
 * System-admin selalu dapat 'admin'.
 * priority_access tidak perlu jadi anggota dept tertentu.
 */
async function resolveRole(userId, systemRole, deptId = null) {
  if (systemRole === 'admin') return 'admin';

  // Cek apakah user punya priority_access di MANAPUN
  const [[pa]] = await db.query(
    `SELECT id FROM user_departments WHERE user_id=? AND daily_job_role='priority_access' LIMIT 1`,
    [userId]
  );
  if (pa) return 'priority_access';

  if (!deptId) return null;
  const ud = await getUDept(userId, deptId);
  return ud?.daily_job_role || null;
}

/** Daftar dept_id yang bisa diakses user */
async function accessibleDepts(userId, systemRole) {
  if (systemRole === 'admin') {
    const [rows] = await db.query('SELECT id FROM departments WHERE is_active=1');
    return rows.map(r => r.id);
  }
  const [[pa]] = await db.query(
    `SELECT id FROM user_departments WHERE user_id=? AND daily_job_role='priority_access' LIMIT 1`,
    [userId]
  );
  if (pa) {
    const [rows] = await db.query('SELECT id FROM departments WHERE is_active=1');
    return rows.map(r => r.id);
  }
  const [rows] = await db.query(
    'SELECT dept_id FROM user_departments WHERE user_id=?', [userId]
  );
  return rows.map(r => r.dept_id);
}

/** Log aktivitas (best-effort) */
async function log(jobId, userId, action, detail = null) {
  // Reuse project_activity style – no separate table needed for simplicity
  // We'll just use a lightweight approach: ignore error silently
  try {
    await db.query(
      `INSERT INTO daily_job_comments (job_id, user_id, message)
       VALUES (?,?,?)`,
      [jobId, userId, `[${action.toUpperCase()}] ${detail || ''}`]
    );
  } catch {}
}

const attachUrl = f => f ? `/uploads/dailyjobs/${f}` : null;

/* ══════════════════════════════════════════════════════════
   DEPARTMENTS
══════════════════════════════════════════════════════════ */

exports.listDepts = async (req, res) => {
  try {
    const { id: uid, role } = req.user;
    const deptIds = await accessibleDepts(uid, role);
    if (!deptIds.length) return res.json([]);

    const [rows] = await db.query(
      `SELECT d.*,
         u.name head_name,
         COUNT(DISTINCT ud.user_id) member_count
       FROM departments d
       LEFT JOIN users u             ON u.id = d.head_user_id
       LEFT JOIN user_departments ud ON ud.dept_id = d.id
       WHERE d.id IN (?) AND d.is_active=1
       GROUP BY d.id
       ORDER BY d.name`,
      [deptIds]
    );
    res.json(rows);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.createDept = async (req, res) => {
  try {
    const { name, code, color = '#007AFF', icon = '🏢', description, head_user_id } = req.body;
    if (!name?.trim() || !code?.trim()) return res.status(400).json({ message: 'Nama & kode wajib' });

    const [r] = await db.query(
      `INSERT INTO departments (name,code,color,icon,description,head_user_id)
       VALUES (?,?,?,?,?,?)`,
      [name.trim(), code.trim().toUpperCase(), color, icon, description||null, head_user_id||null]
    );
    res.status(201).json({ message: 'Departemen dibuat', id: r.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Kode dept sudah ada' });
    console.error(e); res.status(500).json({ message: 'Server error' });
  }
};

exports.updateDept = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, color, icon, description, head_user_id, is_active } = req.body;
    await db.query(
      `UPDATE departments SET
         name=COALESCE(?,name), code=COALESCE(?,code),
         color=COALESCE(?,color), icon=COALESCE(?,icon),
         description=COALESCE(?,description),
         head_user_id=IF(?=0,NULL,COALESCE(?,head_user_id)),
         is_active=COALESCE(?,is_active), updated_at=NOW()
       WHERE id=?`,
      [name||null, code||null, color||null, icon||null, description||null,
       head_user_id===0?0:1, head_user_id||null, is_active??null, id]
    );
    res.json({ message: 'Departemen diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.deleteDept = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE departments SET is_active=0 WHERE id=?', [id]);
    res.json({ message: 'Departemen dinonaktifkan' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ── Dept Members ─────────────────────────────────────────── */

exports.getDeptMembers = async (req, res) => {
  try {
    const { deptId } = req.params;
    const [rows] = await db.query(
      `SELECT ud.*, u.name, u.nip, u.email, u.role system_role
       FROM user_departments ud
       JOIN users u ON u.id=ud.user_id
       WHERE ud.dept_id=? ORDER BY ud.daily_job_role, u.name`,
      [deptId]
    );
    res.json(rows);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.upsertDeptMember = async (req, res) => {
  try {
    const { deptId } = req.params;
    const { user_id, daily_job_role = 'staff', is_head = 0 } = req.body;
    if (!user_id) return res.status(400).json({ message: 'user_id wajib' });

    await db.query(
      `INSERT INTO user_departments (user_id, dept_id, daily_job_role, is_head)
       VALUES (?,?,?,?)
       ON DUPLICATE KEY UPDATE daily_job_role=VALUES(daily_job_role), is_head=VALUES(is_head)`,
      [user_id, deptId, daily_job_role, is_head ? 1 : 0]
    );

    if (is_head) {
      await db.query('UPDATE departments SET head_user_id=? WHERE id=?', [user_id, deptId]);
    }
    res.status(201).json({ message: 'Member diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.removeDeptMember = async (req, res) => {
  try {
    const { deptId, userId } = req.params;
    await db.query(
      'DELETE FROM user_departments WHERE dept_id=? AND user_id=?',
      [deptId, userId]
    );
    res.json({ message: 'Member dihapus dari departemen' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   DAILY JOBS — LIST
══════════════════════════════════════════════════════════ */

exports.listJobs = async (req, res) => {
  try {
    const { id: uid, role } = req.user;
    const {
      dept_id, status, priority, shift, date_from, date_to,
      q, user_id: filterUser,
      page = 1, limit = 30,
    } = req.query;
    const offset = (page - 1) * limit;

    const deptIds = await accessibleDepts(uid, role);
    if (!deptIds.length) return res.json({ rows: [], total: 0 });

    const where = ['dj.dept_id IN (?)'];
    const params = [deptIds];

    // dept filter
    if (dept_id) {
      if (!deptIds.includes(+dept_id)) return res.status(403).json({ message: 'Akses dept denied' });
      where.push('dj.dept_id=?'); params.push(+dept_id);
    }

    // supervisor / staff scope — supervisor lihat semua di deptnya, staff hanya miliknya
    const djRole = await resolveRole(uid, role, dept_id ? +dept_id : null);
    if (djRole === 'staff') {
      where.push('dj.user_id=?'); params.push(uid);
    } else if (djRole === 'supervisor' && !dept_id) {
      // ambil dept-dept yg dia supervisi
      const [supDepts] = await db.query(
        `SELECT dept_id FROM user_departments WHERE user_id=? AND daily_job_role='supervisor'`, [uid]
      );
      const ids = supDepts.map(r => r.dept_id);
      if (ids.length) { where.push('dj.dept_id IN (?)'); params.push(ids); }
      else { where.push('dj.user_id=?'); params.push(uid); }
    }

    if (status)      { where.push('dj.status=?');    params.push(status); }
    if (priority)    { where.push('dj.priority=?');  params.push(priority); }
    if (shift)       { where.push('dj.shift=?');     params.push(shift); }
    if (date_from)   { where.push('dj.job_date>=?'); params.push(date_from); }
    if (date_to)     { where.push('dj.job_date<=?'); params.push(date_to); }
    if (filterUser)  { where.push('dj.user_id=?');   params.push(+filterUser); }
    if (q)           { where.push('dj.title LIKE ?'); params.push(`%${q}%`); }

    const whereStr = 'WHERE ' + where.join(' AND ');

    const baseQ = `
      SELECT dj.*,
        u.name  user_name,  u.nip  user_nip,
        rv.name reviewer_name,
        ap.name approver_name,
        d.name  dept_name,  d.code dept_code, d.color dept_color, d.icon dept_icon,
        COUNT(DISTINCT dji.id)  total_items,
        SUM(dji.is_done)        done_items,
        COUNT(DISTINCT djc.id)  comment_count,
        COUNT(DISTINCT dja.id)  attachment_count
      FROM daily_jobs dj
      JOIN departments d              ON d.id  = dj.dept_id
      JOIN users u                    ON u.id  = dj.user_id
      LEFT JOIN users rv              ON rv.id = dj.reviewer_id
      LEFT JOIN users ap              ON ap.id = dj.approver_id
      LEFT JOIN daily_job_items dji   ON dji.job_id = dj.id
      LEFT JOIN daily_job_comments djc ON djc.job_id = dj.id
      LEFT JOIN daily_job_attachments dja ON dja.job_id = dj.id
      ${whereStr}
      GROUP BY dj.id
      ORDER BY dj.job_date DESC, dj.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const countQ = `
      SELECT COUNT(DISTINCT dj.id) total
      FROM daily_jobs dj
      JOIN departments d ON d.id = dj.dept_id
      ${whereStr}
    `;

    const [rows]        = await db.query(baseQ,  [...params, +limit, +offset]);
    const [[{ total }]] = await db.query(countQ, params);

    rows.forEach(r => {
      r.priority_color   = PRI_COLOR[r.priority] || '#8E8E93';
      r.progress_pct     = r.total_items > 0 ? Math.round((r.done_items / r.total_items) * 100) : 0;
    });

    res.json({ rows, total: +total, page: +page, pages: Math.ceil(total / limit) });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   DAILY JOBS — GET ONE
══════════════════════════════════════════════════════════ */

exports.getJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: uid, role } = req.user;

    const [[job]] = await db.query(
      `SELECT dj.*,
         u.name  user_name,  u.nip  user_nip,
         rv.name reviewer_name,
         ap.name approver_name,
         d.name  dept_name, d.code dept_code, d.color dept_color, d.icon dept_icon
       FROM daily_jobs dj
       JOIN departments d ON d.id=dj.dept_id
       JOIN users u       ON u.id=dj.user_id
       LEFT JOIN users rv ON rv.id=dj.reviewer_id
       LEFT JOIN users ap ON ap.id=dj.approver_id
       WHERE dj.id=?`, [id]
    );
    if (!job) return res.status(404).json({ message: 'Job tidak ditemukan' });

    const deptIds = await accessibleDepts(uid, role);
    if (!deptIds.includes(job.dept_id))
      return res.status(403).json({ message: 'Akses ditolak' });

    const [items] = await db.query(
      `SELECT dji.*, u.name done_by_name
       FROM daily_job_items dji
       LEFT JOIN users u ON u.id=dji.done_by
       WHERE dji.job_id=? ORDER BY dji.seq`, [id]
    );

    const [attachments] = await db.query(
      `SELECT dja.*, u.name uploader_name
       FROM daily_job_attachments dja
       JOIN users u ON u.id=dja.user_id
       WHERE dja.job_id=? ORDER BY dja.type, dja.created_at`, [id]
    );
    // attachments.forEach(a => { a.url = attachUrl(a.filename); });
    attachments.forEach(a => {
  a.url = `/api/daily-jobs/file/${a.filename}`;
});

    const [comments] = await db.query(
      `SELECT djc.*, u.name uname, u.role urole
       FROM daily_job_comments djc
       JOIN users u ON u.id=djc.user_id
       WHERE djc.job_id=? AND djc.message NOT LIKE '[%' 
       ORDER BY djc.created_at ASC`, [id]
    );

    job.priority_color = PRI_COLOR[job.priority] || '#8E8E93';
    res.json({ ...job, items, attachments, comments });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   DAILY JOBS — CREATE
══════════════════════════════════════════════════════════ */

exports.createJob = async (req, res) => {
  try {
    const { id: uid, role } = req.user;
    const {
      dept_id, job_date, title, description,
      shift = 'full', priority = 'medium', category, location,
      start_time, end_time, estimated_h, manpower = 1, equipment,
      items = [], // array of {description, seq}
    } = req.body;

    if (!dept_id || !job_date || !title?.trim())
      return res.status(400).json({ message: 'dept_id, job_date, title wajib' });

    const djRole = await resolveRole(uid, role, +dept_id);
    if (!djRole || djRole === 'viewer')
      return res.status(403).json({ message: 'Anda tidak bisa membuat job di dept ini' });

    const [r] = await db.query(
      `INSERT INTO daily_jobs
         (dept_id, user_id, job_date, title, description, shift, priority,
          category, location, start_time, end_time, estimated_h, manpower, equipment)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [dept_id, uid, job_date, title.trim(), description||null,
       shift, priority, category||null, location||null,
       start_time||null, end_time||null, estimated_h||null, manpower, equipment||null]
    );
    const jobId = r.insertId;

    if (Array.isArray(items) && items.length) {
      const vals = items.map((it, i) => [jobId, i + 1, it.description || it]);
      await db.query(
        'INSERT INTO daily_job_items (job_id, seq, description) VALUES ?', [vals]
      );
    }

    res.status(201).json({ message: 'Job dibuat', id: jobId });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   DAILY JOBS — UPDATE
══════════════════════════════════════════════════════════ */

exports.updateJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: uid, role } = req.user;

    const [[job]] = await db.query('SELECT * FROM daily_jobs WHERE id=?', [id]);
    if (!job) return res.status(404).json({ message: 'Tidak ditemukan' });

    const djRole = await resolveRole(uid, role, job.dept_id);
    const isOwner = job.user_id === uid;
    const canEdit = djRole === 'admin' || djRole === 'supervisor' || isOwner;
    if (!canEdit) return res.status(403).json({ message: 'Akses ditolak' });
    if (job.status === 'approved' && djRole !== 'admin')
      return res.status(400).json({ message: 'Job sudah approved, tidak bisa diedit' });

    const {
      title, description, shift, priority, category, location,
      start_time, end_time, actual_start, actual_end,
      estimated_h, actual_h, manpower, equipment, status,
    } = req.body;

    const fields = []; const vals = [];
    const addF = (f, v) => { if (v !== undefined) { fields.push(`${f}=?`); vals.push(v); } };

    addF('title',        title?.trim());
    addF('description',  description);
    addF('shift',        shift);
    addF('priority',     priority);
    addF('category',     category);
    addF('location',     location);
    addF('start_time',   start_time);
    addF('end_time',     end_time);
    addF('actual_start', actual_start);
    addF('actual_end',   actual_end);
    addF('estimated_h',  estimated_h);
    addF('actual_h',     actual_h);
    addF('manpower',     manpower);
    addF('equipment',    equipment);

    // Status flow: hanya owner bisa submit, supervisor bisa review, approver bisa approve
    if (status && status !== job.status) {
      const allowed =
        (status === 'submitted' && isOwner && job.status === 'draft') ||
        (status === 'reviewed'  && (djRole === 'supervisor' || djRole === 'admin') && job.status === 'submitted') ||
        (status === 'approved'  && (djRole === 'supervisor' || djRole === 'admin')) ||
        (status === 'rejected'  && (djRole === 'supervisor' || djRole === 'admin')) ||
        (status === 'draft'     && isOwner && job.status === 'submitted') || // recall
        djRole === 'admin';

      if (!allowed) return res.status(400).json({ message: `Tidak bisa ubah status ke ${status}` });
      addF('status', status);
      if (status === 'reviewed') { addF('reviewer_id', uid); addF('reviewed_at', new Date()); }
      if (status === 'approved') { addF('approver_id', uid); addF('approved_at', new Date()); }
    }

    if (fields.length) {
      fields.push('updated_at=NOW()');
      await db.query(
        `UPDATE daily_jobs SET ${fields.join(',')} WHERE id=?`,
        [...vals, id]
      );
    }
    res.json({ message: 'Job diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   DAILY JOBS — DELETE
══════════════════════════════════════════════════════════ */

exports.deleteJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: uid, role } = req.user;

    const [[job]] = await db.query('SELECT * FROM daily_jobs WHERE id=?', [id]);
    if (!job) return res.status(404).json({ message: 'Tidak ditemukan' });

    const djRole = await resolveRole(uid, role, job.dept_id);
    if (djRole !== 'admin' && djRole !== 'supervisor' && job.user_id !== uid)
      return res.status(403).json({ message: 'Akses ditolak' });
    if (job.status === 'approved' && djRole !== 'admin')
      return res.status(400).json({ message: 'Job approved tidak bisa dihapus' });

    // Hapus file attachments
    const [atts] = await db.query('SELECT filename FROM daily_job_attachments WHERE job_id=?', [id]);
    const DIR = path.join(__dirname, '../uploads/dailyjobs');
    for (const a of atts) {
      const fp = path.join(DIR, a.filename);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }

    await db.query('DELETE FROM daily_jobs WHERE id=?', [id]);
    res.json({ message: 'Job dihapus' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   CHECKLIST ITEMS
══════════════════════════════════════════════════════════ */

exports.setItems = async (req, res) => {
  try {
    const { id } = req.params;
    const { items } = req.body; // [{description, seq?, note?}]
    if (!Array.isArray(items)) return res.status(400).json({ message: 'items harus array' });

    await db.query('DELETE FROM daily_job_items WHERE job_id=?', [id]);
    if (items.length) {
      const vals = items.map((it, i) => [id, it.seq || i + 1, it.description || it, it.note || null]);
      await db.query(
        'INSERT INTO daily_job_items (job_id, seq, description, note) VALUES ?', [vals]
      );
    }
    res.json({ message: 'Checklist diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.toggleItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { id: uid } = req.user;
    const { is_done, note } = req.body;

    await db.query(
      `UPDATE daily_job_items
       SET is_done=?, done_by=IF(?,?,NULL), done_at=IF(?,NOW(),NULL), note=COALESCE(?,note)
       WHERE id=?`,
      [is_done ? 1 : 0, is_done, uid, is_done, note||null, itemId]
    );
    res.json({ message: 'Item diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   ATTACHMENTS
══════════════════════════════════════════════════════════ */

exports.addAttachment = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: uid } = req.user;
    const { type = 'other', caption } = req.body;

    if (!req.file) return res.status(400).json({ message: 'File wajib diupload' });

    const [r] = await db.query(
      `INSERT INTO daily_job_attachments
         (job_id, user_id, type, filename, original_name, mime_type, file_size, caption)
       VALUES (?,?,?,?,?,?,?,?)`,
      [id, uid, type, req.file.filename, req.file.originalname,
       req.file.mimetype, req.file.size, caption||null]
    );
res.status(201).json({
  message: 'File diupload',
  id: r.insertId,
  url: `/api/daily-jobs/file/${req.file.filename}`,
});
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.deleteAttachment = async (req, res) => {
  try {
    const { attId } = req.params;
    const { id: uid, role } = req.user;

    const [[att]] = await db.query(
      'SELECT * FROM daily_job_attachments WHERE id=?', [attId]
    );
    if (!att) return res.status(404).json({ message: 'Attachment tidak ditemukan' });
    if (att.user_id !== uid && role !== 'admin')
      return res.status(403).json({ message: 'Akses ditolak' });

    const fp = path.join(__dirname, '../uploads/dailyjobs', att.filename);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);

    await db.query('DELETE FROM daily_job_attachments WHERE id=?', [attId]);
    res.json({ message: 'Attachment dihapus' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   COMMENTS
══════════════════════════════════════════════════════════ */

exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: uid } = req.user;
    const { message } = req.body;
    if (!message?.trim()) return res.status(400).json({ message: 'Komentar kosong' });

    const [r] = await db.query(
      'INSERT INTO daily_job_comments (job_id, user_id, message) VALUES (?,?,?)',
      [id, uid, message.trim()]
    );
    res.status(201).json({ message: 'Komentar ditambahkan', id: r.insertId });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.deleteComment = async (req, res) => {
  try {
    const { cid } = req.params;
    const { id: uid, role } = req.user;
    const [[c]] = await db.query('SELECT user_id FROM daily_job_comments WHERE id=?', [cid]);
    if (!c) return res.status(404).json({ message: 'Tidak ditemukan' });
    if (c.user_id !== uid && role !== 'admin')
      return res.status(403).json({ message: 'Akses ditolak' });
    await db.query('DELETE FROM daily_job_comments WHERE id=?', [cid]);
    res.json({ message: 'Komentar dihapus' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   STATUS ACTIONS (submit / review / approve / reject)
══════════════════════════════════════════════════════════ */

exports.actionJob = async (req, res) => {
  try {
    const { id, action } = req.params; // action: submit|review|approve|reject|recall
    const { id: uid, role } = req.user;
    const { note } = req.body;

    const [[job]] = await db.query('SELECT * FROM daily_jobs WHERE id=?', [id]);
    if (!job) return res.status(404).json({ message: 'Tidak ditemukan' });

    const djRole  = await resolveRole(uid, role, job.dept_id);
    const isOwner = job.user_id === uid;

    const map = {
      submit:  { from: 'draft',      to: 'submitted', allow: () => isOwner },
      recall:  { from: 'submitted',  to: 'draft',     allow: () => isOwner },
      review:  { from: 'submitted',  to: 'reviewed',  allow: () => ['admin','supervisor'].includes(djRole) },
      approve: { from: ['reviewed','submitted'], to: 'approved', allow: () => ['admin','supervisor'].includes(djRole) },
      reject:  { from: ['reviewed','submitted','approved'], to: 'rejected', allow: () => ['admin','supervisor'].includes(djRole) },
    };

    const act = map[action];
    if (!act) return res.status(400).json({ message: 'Action tidak valid' });

    const fromArr = Array.isArray(act.from) ? act.from : [act.from];
    if (!fromArr.includes(job.status))
      return res.status(400).json({ message: `Status harus ${act.from} untuk ${action}` });
    if (!act.allow())
      return res.status(403).json({ message: 'Anda tidak berwenang melakukan aksi ini' });

    const fields = ['status=?', 'updated_at=NOW()']; const vals = [act.to];
    if (action === 'review')  { fields.push('reviewer_id=?','reviewed_at=NOW()'); vals.push(uid); }
    if (action === 'approve') { fields.push('approver_id=?','approved_at=NOW()'); vals.push(uid); }
    if (note)                 { fields.push('reviewer_note=?'); vals.push(note); }

    await db.query(`UPDATE daily_jobs SET ${fields.join(',')} WHERE id=?`, [...vals, id]);
    await log(+id, uid, action, note || '');

    res.json({ message: `Job di-${action}` });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   SUMMARY / MONITORING
══════════════════════════════════════════════════════════ */

exports.getSummary = async (req, res) => {
  try {
    const { id: uid, role } = req.user;
    const { dept_id, date_from, date_to, period = 'month' } = req.query;

    const deptIds = await accessibleDepts(uid, role);
    if (!deptIds.length) return res.json({});

    let targetDepts = deptIds;
    if (dept_id && deptIds.includes(+dept_id)) targetDepts = [+dept_id];

    // Date range default: bulan ini
    const now = new Date();
    const df = date_from || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const dt = date_to   || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()}`;

    // Totals
    const [[totals]] = await db.query(
      `SELECT
         COUNT(*) total,
         SUM(status='draft')      draft,
         SUM(status='submitted')  submitted,
         SUM(status='reviewed')   reviewed,
         SUM(status='approved')   approved,
         SUM(status='rejected')   rejected,
         SUM(priority='critical') critical,
         SUM(priority='high')     high_pri,
         SUM(priority='medium')   medium_pri,
         SUM(priority='low')      low_pri,
         AVG(actual_h)            avg_actual_h,
         SUM(manpower)            total_manpower
       FROM daily_jobs
       WHERE dept_id IN (?) AND job_date BETWEEN ? AND ?`,
      [targetDepts, df, dt]
    );

    // Per-dept
    const [byDept] = await db.query(
      `SELECT d.id, d.name, d.code, d.color, d.icon,
         COUNT(dj.id) total,
         SUM(dj.status='approved') approved,
         SUM(dj.status='submitted') pending
       FROM departments d
       LEFT JOIN daily_jobs dj ON dj.dept_id=d.id AND dj.job_date BETWEEN ? AND ?
       WHERE d.id IN (?)
       GROUP BY d.id ORDER BY total DESC`,
      [df, dt, targetDepts]
    );

    // Per-user (top performers)
    const [byUser] = await db.query(
      `SELECT u.id, u.name, u.nip, d.name dept_name, d.color dept_color,
         COUNT(dj.id) total,
         SUM(dj.status='approved') approved
       FROM daily_jobs dj
       JOIN users u       ON u.id  = dj.user_id
       JOIN departments d ON d.id  = dj.dept_id
       WHERE dj.dept_id IN (?) AND dj.job_date BETWEEN ? AND ?
       GROUP BY u.id, d.id
       ORDER BY total DESC LIMIT 10`,
      [targetDepts, df, dt]
    );

    // Trend harian (7 hari terakhir)
    const [dailyTrend] = await db.query(
      `SELECT job_date, COUNT(*) total, SUM(status='approved') approved
       FROM daily_jobs
       WHERE dept_id IN (?) AND job_date >= DATE_SUB(?, INTERVAL 14 DAY)
       GROUP BY job_date ORDER BY job_date`,
      [targetDepts, dt]
    );

    // Kategori
    const [byCategory] = await db.query(
      `SELECT COALESCE(category,'—') category, COUNT(*) cnt
       FROM daily_jobs
       WHERE dept_id IN (?) AND job_date BETWEEN ? AND ?
       GROUP BY category ORDER BY cnt DESC LIMIT 10`,
      [targetDepts, df, dt]
    );

    // Shift distribution
    const [byShift] = await db.query(
      `SELECT shift, COUNT(*) cnt
       FROM daily_jobs
       WHERE dept_id IN (?) AND job_date BETWEEN ? AND ?
       GROUP BY shift`,
      [targetDepts, df, dt]
    );

    res.json({ totals, byDept, byUser, dailyTrend, byCategory, byShift, date_from: df, date_to: dt });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   EXPORT CSV
══════════════════════════════════════════════════════════ */

exports.exportCSV = async (req, res) => {
  try {
    const { id: uid, role } = req.user;
    const { dept_id, date_from, date_to, status } = req.query;

    const deptIds = await accessibleDepts(uid, role);
    if (!deptIds.length) return res.status(403).json({ message: 'Akses ditolak' });

    const where = ['dj.dept_id IN (?)'];
    const params = [deptIds];
    if (dept_id)  { where.push('dj.dept_id=?');    params.push(+dept_id); }
    if (status)   { where.push('dj.status=?');     params.push(status); }
    if (date_from){ where.push('dj.job_date>=?');  params.push(date_from); }
    if (date_to)  { where.push('dj.job_date<=?');  params.push(date_to); }

    const [rows] = await db.query(
      `SELECT dj.id, dj.job_date, dj.title, dj.description,
         dj.shift, dj.priority, dj.status, dj.category, dj.location,
         dj.start_time, dj.end_time, dj.actual_start, dj.actual_end,
         dj.estimated_h, dj.actual_h, dj.manpower, dj.equipment,
         dj.reviewer_note, dj.created_at,
         u.name  user_name,  u.nip  user_nip,
         rv.name reviewer_name, ap.name approver_name,
         d.name  dept_name,  d.code dept_code
       FROM daily_jobs dj
       JOIN departments d ON d.id=dj.dept_id
       JOIN users u       ON u.id=dj.user_id
       LEFT JOIN users rv ON rv.id=dj.reviewer_id
       LEFT JOIN users ap ON ap.id=dj.approver_id
       WHERE ${where.join(' AND ')}
       ORDER BY dj.job_date DESC, dj.created_at DESC`,
      params
    );

    const headers = [
      'ID','Tanggal','Judul','Deskripsi','Departemen','Kode Dept',
      'Shift','Prioritas','Status','Kategori','Lokasi',
      'Rencana Mulai','Rencana Selesai','Aktual Mulai','Aktual Selesai',
      'Est Jam','Aktual Jam','Manpower','Peralatan',
      'Pelapor','NIP','Reviewer','Approver','Catatan Reviewer','Dibuat'
    ];
    const csvRows = rows.map(r => [
      r.id, r.job_date, `"${(r.title||'').replace(/"/g,'""')}"`,
      `"${(r.description||'').replace(/"/g,'""')}"`,
      r.dept_name, r.dept_code, r.shift, r.priority, r.status,
      r.category||'—', r.location||'—',
      r.start_time||'—', r.end_time||'—',
      r.actual_start||'—', r.actual_end||'—',
      r.estimated_h||'—', r.actual_h||'—', r.manpower,
      `"${(r.equipment||'').replace(/"/g,'""')}"`,
      r.user_name, r.user_nip||'—', r.reviewer_name||'—', r.approver_name||'—',
      `"${(r.reviewer_note||'').replace(/"/g,'""')}"`,
      r.created_at,
    ]);

    const csv = [headers.join(','), ...csvRows.map(r => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="dailyjobs-${Date.now()}.csv"`);
    res.send('\uFEFF' + csv);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

/* ══════════════════════════════════════════════════════════
   ROLE MANAGEMENT (admin only)
══════════════════════════════════════════════════════════ */

exports.listAllUsers = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.nip, u.email, u.role system_role, u.status,
         GROUP_CONCAT(
           CONCAT(d.code,'/',ud.daily_job_role)
           ORDER BY d.code SEPARATOR ', '
         ) dept_roles
       FROM users u
       LEFT JOIN user_departments ud ON ud.user_id=u.id
       LEFT JOIN departments d ON d.id=ud.dept_id
       WHERE u.status='active'
       GROUP BY u.id
       ORDER BY u.name`
    );
    res.json(rows);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.getUserDeptRoles = async (req, res) => {
  try {
    const { userId } = req.params;
    const [rows] = await db.query(
      `SELECT ud.*, d.name dept_name, d.code, d.color, d.icon
       FROM user_departments ud
       JOIN departments d ON d.id=ud.dept_id
       WHERE ud.user_id=?`, [userId]
    );
    res.json(rows);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};