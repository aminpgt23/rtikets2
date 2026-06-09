// maintenanceController.js — Full Professional Edition (Updated)
// Perubahan:
// - 4g3s (user role maupun maintenance role) bisa akses & input maintenance + handling
// - Form maintenance & handling: field category dari settings (category_variant)
// - Handling bisa tanpa machine (machine_id opsional)
// - Dashboard: "Sering Bermasalah" hanya mesin >5x dari handling
// - Dashboard: "Top Mesin" = 5 mesin paling banyak di maintenance
// - Dashboard: card baru "Mesin Belum Pernah Maintenance" dengan logika looping

const db   = require('../config/db');
const fs   = require('fs');
const path = require('path');
const sharp = require('sharp');

let PDFDocument;
try { PDFDocument = require('pdfkit'); } catch { PDFDocument = null; }

// ═══════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════

const getPersonnelRole = async (userId) => {
  const [[row]] = await db.query(
    'SELECT role FROM maintenance_personnel WHERE user_id=?', [userId]
  );
  return row ? row.role : null;
};

// canView: admin, user role 4g3s, atau terdaftar di maintenance_personnel
const canView = async (userId, userRole) => {
  if (userRole === 'admin') return true;
  if (userRole === '4g3s') return true;
  const role = await getPersonnelRole(userId);
  return !!role;
};

// canEdit: admin, user role 4g3s, atau maintenance role editor/admin/4g3s
const canEdit = async (userId, userRole) => {
  if (userRole === 'admin') return true;
  if (userRole === '4g3s') return true;
  const role = await getPersonnelRole(userId);
  return role === 'editor' || role === 'admin' || role === '4g3s';
};

const canManageResources = async (userId, userRole) => {
  if (userRole === 'admin') return true;
  const role = await getPersonnelRole(userId);
  return role === 'editor' || role === 'admin';
};

// Check apakah kolom ada di tabel
const checkColumnExists = async (tableName, columnName) => {
  try {
    const [rows] = await db.query(`SHOW COLUMNS FROM ${tableName} LIKE ?`, [columnName]);
    return rows.length > 0;
  } catch {
    return false;
  }
};

// const savePhotos = async (files, recordId, type) => {
//   if (!files || !files.length) return [];
//   const urls = [];
//   for (const file of files) {
//     const url = `/uploads/maintenance/${file.filename}`;
//     try {
//       await db.query(
//         `INSERT INTO maintenance_photos (record_id, type, filename, url) VALUES (?,?,?,?)`,
//         [recordId, type, file.filename, url]
//       );
//       urls.push(url);
//     } catch (e) {
//       console.error(`[savePhotos] Error:`, e.message);
//     }
//   }
//   return urls;
// };

const savePhotos = async (files, recordId, type) => {
  if (!files || !files.length) return [];
  const urls = [];
  for (const file of files) {
    const inputPath = file.path; // file sudah tersimpan oleh multer
    const outputFilename = `compressed_${Date.now()}_${file.originalname.replace(/\.[^.]+$/, '.jpg')}`;
    const outputPath = path.join(__dirname, '../uploads/maintenance', outputFilename);

    try {
      // Kompres gambar
      await sharp(inputPath)
        .resize({ width: 1200, height: 1200, fit: 'inside' }) // maks 1200px
        .jpeg({ quality: 70 }) // kualitas 70%
        .toFile(outputPath);

      // Hapus file asli (opsional, agar tidak membebani disk)
      if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);

      const url = `/uploads/maintenance/${outputFilename}`;
      await db.query(
        `INSERT INTO maintenance_photos (record_id, type, filename, url) VALUES (?,?,?,?)`,
        [recordId, type, outputFilename, url]
      );
      urls.push(url);
    } catch (e) {
      console.error(`[savePhotos] Error kompresi:`, e.message);
      // Jika gagal kompresi, tetap simpan file asli
      const url = `/uploads/maintenance/${file.filename}`;
      await db.query(
        `INSERT INTO maintenance_photos (record_id, type, filename, url) VALUES (?,?,?,?)`,
        [recordId, type, file.filename, url]
      );
      urls.push(url);
    }
  }
  return urls;
};

// ═══════════════════════════════════════════════════════════════════
// SETTINGS CATEGORIES
// ═══════════════════════════════════════════════════════════════════

// Ambil category_variant dari tabel settings untuk digunakan di form
exports.getCategories = async (req, res) => {
  try {
    // Coba ambil dari settings dengan key 'category_variant'
    let categories = [];
    try {
      const [[setting]] = await db.query(
        `SELECT value FROM settings WHERE \`key\` = 'category_variant' LIMIT 1`
      );
      if (setting?.value) {
        // Value bisa berupa JSON array string atau comma-separated
        try {
          const parsed = JSON.parse(setting.value);
          categories = Array.isArray(parsed) ? parsed : [];
        } catch {
          categories = setting.value.split(',').map(s => s.trim()).filter(Boolean);
        }
      }
    } catch {
      // Fallback: coba kolom lain
      try {
        const [rows] = await db.query(
          `SELECT * FROM settings WHERE \`key\` LIKE '%category%' OR \`key\` LIKE '%variant%' LIMIT 10`
        );
        if (rows.length > 0) {
          categories = rows.map(r => r.value || r.name || r.key).filter(Boolean);
        }
      } catch { categories = []; }
    }
    res.json({ categories });
  } catch (e) {
    console.error('[getCategories]', e);
    res.json({ categories: [] });
  }
};

// ═══════════════════════════════════════════════════════════════════
// PERSONNEL MANAGEMENT
// ═══════════════════════════════════════════════════════════════════

exports.listPersonnel = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT mp.id, mp.user_id, mp.role, mp.created_at,
             u.name, u.nip, u.email, u.no_wa,
             u.role AS user_role, u.status
      FROM maintenance_personnel mp
      JOIN users u ON mp.user_id = u.id
      ORDER BY u.name ASC
    `);
    res.json(rows);
  } catch (e) {
    console.error('[listPersonnel]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.addPersonnel = async (req, res) => {
  try {
    const { user_id, role = 'viewer' } = req.body;
    if (!user_id) return res.status(400).json({ message: 'user_id required' });
    if (!['viewer','editor','4g3s','admin'].includes(role)) {
      return res.status(400).json({ message: 'Role tidak valid (viewer/editor/4g3s/admin)' });
    }

    const [exists] = await db.query('SELECT id FROM users WHERE id=?', [user_id]);
    if (!exists.length) return res.status(404).json({ message: 'User tidak ditemukan' });

    await db.query(
      `INSERT INTO maintenance_personnel (user_id, role, created_by)
       VALUES (?,?,?)
       ON DUPLICATE KEY UPDATE role = VALUES(role)`,
      [user_id, role, req.user.id]
    );
    res.status(201).json({ message: 'Personil berhasil ditambahkan' });
  } catch (e) {
    console.error('[addPersonnel]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.updatePersonnelRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    if (!['viewer','editor','4g3s','admin'].includes(role)) {
      return res.status(400).json({ message: 'Role tidak valid' });
    }
    const [r] = await db.query(
      `UPDATE maintenance_personnel SET role=? WHERE user_id=?`,
      [role, userId]
    );
    if (!r.affectedRows) return res.status(404).json({ message: 'Personil tidak ditemukan' });
    res.json({ message: 'Role diperbarui' });
  } catch (e) {
    console.error('[updatePersonnelRole]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.removePersonnel = async (req, res) => {
  try {
    await db.query(
      'DELETE FROM maintenance_personnel WHERE user_id=?',
      [req.params.userId]
    );
    res.json({ message: 'Personil dihapus' });
  } catch (e) {
    console.error('[removePersonnel]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.allUsers = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.id, u.name, u.nip, u.email, u.no_wa, u.role,
             mp.role AS maintenance_role,
             IF(mp.user_id IS NOT NULL, 1, 0) AS is_personnel
      FROM users u
      LEFT JOIN maintenance_personnel mp ON mp.user_id = u.id
      WHERE u.status = 'active'
      ORDER BY u.name ASC
    `);
    res.json(rows);
  } catch (e) {
    console.error('[allUsers]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

// ═══════════════════════════════════════════════════════════════════
// MACHINES
// ═══════════════════════════════════════════════════════════════════

exports.listMachines = async (req, res) => {
  try {
    const access = await canView(req.user.id, req.user.role);
    if (!access) return res.status(403).json({ message: 'Anda bukan personil maintenance' });

    const {
      q, status, sort = 'name', order = 'asc',
      page = 1, limit = 500
    } = req.query;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];

    if (q) {
      where += ' AND (m.name LIKE ? OR m.machine_code LIKE ? OR m.location LIKE ?)';
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (status) {
      where += ' AND m.status = ?';
      params.push(status);
    }

    const allowedSort = ['name','machine_code','location','status','created_at'];
    const safeSort  = allowedSort.includes(sort) ? sort : 'name';
    const safeOrder = order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const [rows] = await db.query(`
      SELECT m.*,
             u.name  AS created_by_name,
             (SELECT COUNT(*) FROM machine_schedules WHERE machine_id = m.id) AS schedule_count,
             (SELECT COUNT(*) FROM maintenance_records  WHERE machine_id = m.id) AS record_count,
             (SELECT MAX(created_at)
              FROM maintenance_records WHERE machine_id = m.id) AS last_maintenance
      FROM machines m
      LEFT JOIN users u ON m.created_by = u.id
      ${where}
      ORDER BY m.${safeSort} ${safeOrder}
      LIMIT ? OFFSET ?
    `, [...params, +limit, +offset]);

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM machines m ${where}`,
      params
    );

    res.json({ rows, total: +total, page: +page, pages: Math.ceil(total / limit) });
  } catch (e) {
    console.error('[listMachines]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.createMachine = async (req, res) => {
  try {
    const ok = await canManageResources(req.user.id, req.user.role);
    if (!ok) return res.status(403).json({ message: 'Anda tidak memiliki akses untuk mengelola mesin' });

    const { name, machine_code, location, description } = req.body;
    if (!name || !machine_code) {
      return res.status(400).json({ message: 'Nama dan kode mesin wajib diisi' });
    }

    const [r] = await db.query(
      `INSERT INTO machines (name, machine_code, location, description, created_by)
       VALUES (?,?,?,?,?)`,
      [name, machine_code, location || null, description || null, req.user.id]
    );
    res.status(201).json({ message: 'Mesin ditambahkan', id: r.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Kode mesin sudah digunakan' });
    }
    console.error('[createMachine]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.updateMachine = async (req, res) => {
  try {
    const ok = await canManageResources(req.user.id, req.user.role);
    if (!ok) return res.status(403).json({ message: 'Anda tidak memiliki akses untuk mengelola mesin' });

    const { id } = req.params;
    const { name, machine_code, location, description, status } = req.body;

    const [[existing]] = await db.query('SELECT * FROM machines WHERE id=?', [id]);
    if (!existing) return res.status(404).json({ message: 'Mesin tidak ditemukan' });

    await db.query(
      `UPDATE machines
       SET name=?, machine_code=?, location=?, description=?, status=?, updated_at=NOW()
       WHERE id=?`,
      [
        name         || existing.name,
        machine_code || existing.machine_code,
        location     !== undefined ? location     : existing.location,
        description  !== undefined ? description  : existing.description,
        status       || existing.status,
        id
      ]
    );
    res.json({ message: 'Mesin diperbarui' });
  } catch (e) {
    console.error('[updateMachine]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.deleteMachine = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Hanya admin yang bisa menghapus mesin' });
    }
    await db.query('DELETE FROM machines WHERE id=?', [req.params.id]);
    res.json({ message: 'Mesin dihapus' });
  } catch (e) {
    console.error('[deleteMachine]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

// ═══════════════════════════════════════════════════════════════════
// SCHEDULES
// ═══════════════════════════════════════════════════════════════════

exports.listSchedules = async (req, res) => {
  try {
    const access = await canView(req.user.id, req.user.role);
    if (!access) return res.status(403).json({ message: 'Anda bukan personil maintenance' });

    const {
      machine_id, from, to, status, pic_user_id,
      sort = 'start_date', order = 'desc',
      page = 1, limit = 50
    } = req.query;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];

    if (machine_id) { where += ' AND ms.machine_id=?';     params.push(machine_id); }
    if (from)       { where += ' AND ms.start_date >= ?';   params.push(from); }
    if (to)         { where += ' AND ms.end_date <= ?';     params.push(to); }
    if (status)     { where += ' AND ms.status=?';          params.push(status); }
    if (pic_user_id){ where += ' AND ms.pic_user_id=?';     params.push(pic_user_id); }

    const allowedSort = ['start_date','end_date','status','machine_id','created_at'];
    const safeSort  = allowedSort.includes(sort) ? sort : 'start_date';
    const safeOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const hasEndDate   = await checkColumnExists('machine_schedules', 'end_date');
    const hasPicUserId = await checkColumnExists('machine_schedules', 'pic_user_id');

    let selectExtra = '';
    let joinExtra   = '';
    if (hasPicUserId) {
      selectExtra += ', p.name AS pic_name';
      joinExtra   += ' LEFT JOIN users p ON ms.pic_user_id = p.id';
    }

    const [rows] = await db.query(`
      SELECT ms.*,
             m.name AS machine_name, m.machine_code, m.location,
             u.name AS created_by_name
             ${selectExtra},
             (SELECT COUNT(*) FROM maintenance_records WHERE schedule_id = ms.id) AS record_count
      FROM machine_schedules ms
      JOIN machines m ON ms.machine_id = m.id
      LEFT JOIN users u ON ms.created_by = u.id
      ${joinExtra}
      ${where}
      ORDER BY ms.${safeSort} ${safeOrder}
      LIMIT ? OFFSET ?
    `, [...params, +limit, +offset]);

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM machine_schedules ms ${where}`,
      params
    );

    res.json({ rows, total: +total, page: +page, pages: Math.ceil(total / limit) });
  } catch (e) {
    console.error('[listSchedules]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.recentSchedules = async (req, res) => {
  try {
    const hasPicUserId = await checkColumnExists('machine_schedules', 'pic_user_id');
    let selectExtra = '';
    let joinExtra   = '';
    if (hasPicUserId) {
      selectExtra += ', p.name AS pic_name';
      joinExtra   += ' LEFT JOIN users p ON ms.pic_user_id = p.id';
    }

    const [rows] = await db.query(`
      SELECT ms.*,
             m.name AS machine_name, m.machine_code
             ${selectExtra},
             DATEDIFF(ms.start_date, CURDATE()) AS days_until
      FROM machine_schedules ms
      JOIN machines m ON ms.machine_id = m.id
      ${joinExtra}
      WHERE ms.status = 'scheduled'
        AND ms.start_date >= CURDATE()
      ORDER BY ms.start_date ASC
      LIMIT 7
    `);
    res.json(rows);
  } catch (e) {
    console.error('[recentSchedules]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.createSchedule = async (req, res) => {
  try {
    const ok = await canManageResources(req.user.id, req.user.role);
    if (!ok) return res.status(403).json({ message: 'Anda tidak memiliki akses untuk mengelola jadwal' });

    const { machine_id, start_date, end_date, notes, pic_user_id } = req.body;
    if (!machine_id || !start_date) {
      return res.status(400).json({ message: 'machine_id dan start_date wajib' });
    }

    const finalEnd = end_date || start_date;
    if (new Date(finalEnd) < new Date(start_date)) {
      return res.status(400).json({ message: 'Tanggal selesai harus >= tanggal mulai' });
    }

    const [[mRow]] = await db.query(
      'SELECT id FROM machines WHERE id=? AND status="active"',
      [machine_id]
    );
    if (!mRow) return res.status(404).json({ message: 'Mesin tidak ditemukan / nonaktif' });

    const hasEndDate   = await checkColumnExists('machine_schedules', 'end_date');
    const hasPicUserId = await checkColumnExists('machine_schedules', 'pic_user_id');

    let fields = 'machine_id, start_date, notes, created_by';
    let values = '?,?,?,?';
    let params = [machine_id, start_date, notes || null, req.user.id];

    if (hasEndDate) { fields += ', end_date'; values += ',?'; params.push(finalEnd); }
    if (hasPicUserId) { fields += ', pic_user_id'; values += ',?'; params.push(pic_user_id || null); }

    const [r] = await db.query(
      `INSERT INTO machine_schedules (${fields}) VALUES (${values})`,
      params
    );
    res.status(201).json({ message: 'Jadwal dibuat', id: r.insertId });
  } catch (e) {
    console.error('[createSchedule]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.updateSchedule = async (req, res) => {
  try {
    const ok = await canManageResources(req.user.id, req.user.role);
    if (!ok) return res.status(403).json({ message: 'Anda tidak memiliki akses untuk mengelola jadwal' });

    const { id } = req.params;
    const [[existing]] = await db.query('SELECT * FROM machine_schedules WHERE id=?', [id]);
    if (!existing) return res.status(404).json({ message: 'Jadwal tidak ditemukan' });

    const { start_date, end_date, notes, pic_user_id, status } = req.body;

    const hasEndDate   = await checkColumnExists('machine_schedules', 'end_date');
    const hasPicUserId = await checkColumnExists('machine_schedules', 'pic_user_id');
    const hasStatus    = await checkColumnExists('machine_schedules', 'status');

    let updates = [];
    let params  = [];

    if (start_date) { updates.push('start_date=?'); params.push(start_date); }
    if (hasEndDate && end_date) { updates.push('end_date=?'); params.push(end_date); }
    if (notes !== undefined) { updates.push('notes=?'); params.push(notes); }
    if (hasPicUserId && pic_user_id !== undefined) { updates.push('pic_user_id=?'); params.push(pic_user_id); }
    if (hasStatus && status) { updates.push('status=?'); params.push(status); }

    updates.push('updated_at=NOW()');
    params.push(id);

    if (updates.length > 1) {
      await db.query(`UPDATE machine_schedules SET ${updates.join(', ')} WHERE id=?`, params);
    }
    res.json({ message: 'Jadwal diperbarui' });
  } catch (e) {
    console.error('[updateSchedule]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.deleteSchedule = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Hanya admin yang bisa menghapus jadwal' });
    }
    await db.query('DELETE FROM machine_schedules WHERE id=?', [req.params.id]);
    res.json({ message: 'Jadwal dihapus' });
  } catch (e) {
    console.error('[deleteSchedule]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

// ═══════════════════════════════════════════════════════════════════
// MAINTENANCE RECORDS
// ═══════════════════════════════════════════════════════════════════

exports.listRecords = async (req, res) => {
  try {
    const access = await canView(req.user.id, req.user.role);
    if (!access) return res.status(403).json({ message: 'Anda bukan personil maintenance' });

    const {
      type, status, machine_id, personnel_id, from, to,
      q, priority, shift,
      sort = 'created_at', order = 'desc',
      page = 1, limit = 20
    } = req.query;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];

    if (type)        { where += ' AND mr.type=?';     params.push(type); }
    if (status)      { where += ' AND mr.status=?';   params.push(status); }
    if (machine_id)  { where += ' AND mr.machine_id=?'; params.push(machine_id); }
    if (priority)    { where += ' AND mr.priority=?'; params.push(priority); }
    if (shift)       { where += ' AND mr.shift=?';    params.push(shift); }
    if (from)        { where += ' AND DATE(mr.created_at) >= ?'; params.push(from); }
    if (to)          { where += ' AND DATE(mr.created_at) <= ?'; params.push(to); }
    if (personnel_id) {
      where += ' AND EXISTS (SELECT 1 FROM maintenance_record_personnel mrp WHERE mrp.record_id=mr.id AND mrp.user_id=?)';
      params.push(personnel_id);
    }
    if (q) {
      where += ' AND (mr.title LIKE ? OR mr.description LIKE ? OR m.name LIKE ? OR m.machine_code LIKE ?)';
      params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }

    const allowedSort = ['created_at','work_date','priority','status','type'];
    const safeSort  = allowedSort.includes(sort) ? sort : 'created_at';
    const safeOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    let photoExists = false;
    try {
      const [tables] = await db.query("SHOW TABLES LIKE 'maintenance_photos'");
      photoExists = tables.length > 0;
    } catch { photoExists = false; }

    let photoBeforeSelect = '';
    let photoAfterSelect  = '';
    if (photoExists) {
      photoBeforeSelect = `, (SELECT COUNT(*) FROM maintenance_photos WHERE record_id=mr.id AND type='before') AS before_count`;
      photoAfterSelect  = `, (SELECT COUNT(*) FROM maintenance_photos WHERE record_id=mr.id AND type='after') AS after_count`;
    }

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total
       FROM maintenance_records mr
       LEFT JOIN machines m ON mr.machine_id = m.id
       ${where}`,
      params
    );

    const [rows] = await db.query(`
      SELECT mr.*,
             m.name AS machine_name, m.machine_code, m.location,
             u.name AS created_by_name,
             ms.start_date AS scheduled_date
             ${photoBeforeSelect}
             ${photoAfterSelect},
             GROUP_CONCAT(DISTINCT p.name ORDER BY p.name SEPARATOR ', ') AS personnel_names
      FROM maintenance_records mr
      LEFT JOIN machines m ON mr.machine_id = m.id
      LEFT JOIN users u ON mr.created_by = u.id
      LEFT JOIN machine_schedules ms ON mr.schedule_id = ms.id
      LEFT JOIN maintenance_record_personnel mrp ON mrp.record_id = mr.id
      LEFT JOIN users p ON mrp.user_id = p.id
      ${where}
      GROUP BY mr.id
      ORDER BY mr.${safeSort} ${safeOrder}
      LIMIT ? OFFSET ?
    `, [...params, +limit, +offset]);

    res.json({ rows, total: +total, page: +page, pages: Math.ceil(total / limit) });
  } catch (e) {
    console.error('[listRecords]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.getRecord = async (req, res) => {
  try {
    const access = await canView(req.user.id, req.user.role);
    if (!access) return res.status(403).json({ message: 'Anda bukan personil maintenance' });

    const [[rec]] = await db.query(`
      SELECT mr.*,
             m.name AS machine_name, m.machine_code, m.location,
             u.name AS created_by_name,
             ms.start_date AS scheduled_date
      FROM maintenance_records mr
      LEFT JOIN machines m ON mr.machine_id = m.id
      LEFT JOIN users u ON mr.created_by = u.id
      LEFT JOIN machine_schedules ms ON mr.schedule_id = ms.id
      WHERE mr.id = ?
    `, [req.params.id]);

    if (!rec) return res.status(404).json({ message: 'Record tidak ditemukan' });

    const [personnel] = await db.query(`
      SELECT u.id, u.name, u.nip, u.no_wa
      FROM maintenance_record_personnel mrp
      JOIN users u ON mrp.user_id = u.id
      WHERE mrp.record_id = ?
    `, [req.params.id]);

    const [logs] = await db.query(`
      SELECT ml.*, u.name AS uname
      FROM maintenance_logs ml
      LEFT JOIN users u ON ml.user_id = u.id
      WHERE ml.record_id = ?
      ORDER BY ml.created_at ASC
    `, [req.params.id]);

    let photos = [];
    try {
      const [tables] = await db.query("SHOW TABLES LIKE 'maintenance_photos'");
      if (tables.length > 0) {
        const [photoRows] = await db.query(`
          SELECT * FROM maintenance_photos
          WHERE record_id = ?
          ORDER BY type ASC, created_at ASC
        `, [req.params.id]);
        photos = photoRows;
      }
    } catch { photos = []; }

    let checklists = [];
    try {
      const [clRows] = await db.query(`
        SELECT rc.*, mc.item_name
        FROM maintenance_record_checklists rc
        JOIN machine_checklists mc ON rc.checklist_id = mc.id
        WHERE rc.record_id = ?
        ORDER BY rc.id ASC
      `, [req.params.id]);
      checklists = clRows;
    } catch { checklists = []; }

    res.json({ ...rec, personnel, logs, photos, checklists });
  } catch (e) {
    console.error('[getRecord]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.createRecord = async (req, res) => {
  try {
    // --- 1. Cek akses ---
    const ok = await canEdit(req.user.id, req.user.role);
    if (!ok) return res.status(403).json({ message: 'Anda tidak memiliki akses edit' });

    // --- 2. Ambil input ---
    const {
      type,
      machine_id,    // opsional untuk handling_problem
      schedule_id,
      title,
      description,
      priority,
      personnel_ids,
      shift,
      sqmpest,
      work_date,
      notes,
      status: inputStatus,
      category,      // field baru: dari settings category_variant
    } = req.body;

    // --- 3. Validasi wajib ---
    if (!type || !title) {
      return res.status(400).json({
        message: 'type dan title wajib diisi',
        received: { type, title }
      });
    }
    // Untuk maintenance, machine_id dan schedule_id wajib
    if (type === 'maintenance') {
      if (!machine_id) return res.status(400).json({ message: 'machine_id wajib untuk maintenance' });
      if (!schedule_id) return res.status(400).json({ message: 'schedule_id wajib untuk maintenance' });
    }

    // --- 4. Validasi shift ---
    let finalShift = null;
    if (shift) {
      const shiftMap = {
        '1': 'I', 'i': 'I', 'I': 'I', 'shift i': 'I', 'shift I': 'I', 'Shift I': 'I',
        '2': 'II', 'ii': 'II', 'II': 'II', 'shift ii': 'II', 'shift II': 'II', 'Shift II': 'II',
        '3': 'III', 'iii': 'III', 'III': 'III', 'shift iii': 'III', 'shift III': 'III', 'Shift III': 'III',
      };
      finalShift = shiftMap[String(shift).trim()] || null;
    }

    // --- 5. Validasi schedule_id (jika ada) ---
    if (schedule_id && machine_id) {
      const [[sched]] = await db.query(
        'SELECT id FROM machine_schedules WHERE id = ? AND machine_id = ?',
        [schedule_id, machine_id]
      );
      if (!sched) return res.status(400).json({ message: 'Jadwal tidak valid untuk mesin ini' });
    }

    // --- 6. Status default "done" ---
    const finalStatus = inputStatus || 'done';
    const completedAt = finalStatus === 'done'
      ? new Date().toISOString().slice(0, 19).replace('T', ' ')
      : null;

    // --- 7. Cek apakah kolom category ada ---
    const hasCategory = await checkColumnExists('maintenance_records', 'category');

    // --- 8. INSERT record ---
    let insertFields = `type, machine_id, schedule_id, title, description, priority, status,
        shift, sqmpest, work_date, notes, created_by, completed_at`;
    let insertValues = '?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?';
    let insertParams = [
      type,
      machine_id ? parseInt(machine_id, 10) : null,
      schedule_id ? parseInt(schedule_id, 10) : null,
      title,
      description || null,
      priority || 'medium',
      finalStatus,
      finalShift,
      sqmpest || null,
      work_date || null,
      notes || null,
      req.user.id,
      completedAt,
    ];

    if (hasCategory && category) {
      insertFields += ', category';
      insertValues += ', ?';
      insertParams.push(category);
    }

    const [result] = await db.query(
      `INSERT INTO maintenance_records (${insertFields}) VALUES (${insertValues})`,
      insertParams
    );

    const recordId = result.insertId;

    // --- 9. Auto-assign personnel ---
    const toAssign = new Set();
    toAssign.add(String(req.user.id));

    if (schedule_id) {
      try {
        const [[sched]] = await db.query('SELECT pic_user_id FROM machine_schedules WHERE id = ?', [schedule_id]);
        if (sched?.pic_user_id) toAssign.add(String(sched.pic_user_id));
      } catch (e) { console.error('PIC lookup error (non-fatal):', e.message); }
    }

    if (personnel_ids) {
      let ids = Array.isArray(personnel_ids)
        ? personnel_ids
        : String(personnel_ids).split(',').filter(Boolean).map(id => id.trim());
      ids.forEach(id => {
        if (id && id !== 'undefined' && id !== 'null') toAssign.add(String(id));
      });
    }

    for (const uid of toAssign) {
      if (uid && uid !== 'undefined' && uid !== 'null') {
        try {
          await db.query(
            'INSERT IGNORE INTO maintenance_record_personnel (record_id, user_id) VALUES (?, ?)',
            [recordId, parseInt(uid, 10)]
          );
        } catch (e) { console.error(`Personnel insert error (${uid}):`, e.message); }
      }
    }

    // --- 10. Upload foto ---
    if (req.files) {
      if (req.files.before?.length) {
        const urls = await savePhotos(req.files.before, recordId, 'before');
        if (urls.length) {
          await db.query('UPDATE maintenance_records SET before_photos = ? WHERE id = ?',
            [JSON.stringify(urls), recordId]);
        }
      }
      if (req.files.after?.length) {
        const urls = await savePhotos(req.files.after, recordId, 'after');
        if (urls.length) {
          await db.query('UPDATE maintenance_records SET after_photos = ? WHERE id = ?',
            [JSON.stringify(urls), recordId]);
        }
      }
    }

    // --- 11. Insert Checklists (Jika ada) ---
    if (req.body.checklists) {
      let clList = [];
      try {
        clList = typeof req.body.checklists === 'string' ? JSON.parse(req.body.checklists) : req.body.checklists;
      } catch (e) {
        console.error('Error parsing checklists', e);
      }
      for (const cl of clList) {
        if (!cl.checklist_id) continue;
        try {
          await db.query(
            'INSERT INTO maintenance_record_checklists (record_id, checklist_id, is_checked, notes) VALUES (?, ?, ?, ?)',
            [recordId, cl.checklist_id, cl.is_checked ? 1 : 0, cl.notes || null]
          );
        } catch (err) {
          console.error('Checklist insert error:', err.message);
        }
      }
    }


    // --- 11. Tulis log ---
    try {
      await db.query(
        'INSERT INTO maintenance_logs (record_id, user_id, message) VALUES (?, ?, ?)',
        [recordId, req.user.id, `Tugas dibuat oleh ${req.user.name} [Status: ${finalStatus}]`]
      );
    } catch (e) { console.error('Log error (non-fatal):', e.message); }

    // --- 12. Update jadwal jika maintenance selesai ---
    if (type === 'maintenance' && schedule_id && finalStatus === 'done') {
      try {
        await db.query(
          `UPDATE machine_schedules SET status = 'in_progress' WHERE id = ? AND status = 'scheduled'`,
          [schedule_id]
        );
      } catch (e) { console.error('Schedule update error (non-fatal):', e.message); }
    }

    return res.status(201).json({ message: 'Tugas berhasil dibuat', id: recordId });

  } catch (e) {
    console.error('[createRecord] ERROR:', e);
    return res.status(500).json({
      message: 'Gagal membuat record',
      error: e.message,
      sqlMessage: e.sqlMessage || null,
    });
  }
};

exports.updateRecord = async (req, res) => {
  try {
    const ok = await canEdit(req.user.id, req.user.role);
    if (!ok) return res.status(403).json({ message: 'Anda tidak memiliki akses edit' });

    const { id } = req.params;
    const [[rec]] = await db.query('SELECT * FROM maintenance_records WHERE id=?', [id]);
    if (!rec) return res.status(404).json({ message: 'Record tidak ditemukan' });

    const {
      status, priority, notes, completed_at, personnel_ids,
      title, description, shift, sqmpest, work_date, category
    } = req.body;

    const hasShift       = await checkColumnExists('maintenance_records', 'shift');
    const hasSqmpest     = await checkColumnExists('maintenance_records', 'sqmpest');
    const hasWorkDate    = await checkColumnExists('maintenance_records', 'work_date');
    const hasCompletedAt = await checkColumnExists('maintenance_records', 'completed_at');
    const hasCategory    = await checkColumnExists('maintenance_records', 'category');

    let updates = [];
    let params  = [];

    if (status)                          { updates.push('status=?');      params.push(status); }
    if (priority)                        { updates.push('priority=?');     params.push(priority); }
    if (notes !== undefined)             { updates.push('notes=?');        params.push(notes); }
    if (title)                           { updates.push('title=?');        params.push(title); }
    if (description !== undefined)       { updates.push('description=?');  params.push(description); }
    if (hasShift && shift !== undefined) { updates.push('shift=?');        params.push(shift); }
    if (hasSqmpest && sqmpest !== undefined) { updates.push('sqmpest=?'); params.push(sqmpest); }
    if (hasWorkDate && work_date !== undefined) { updates.push('work_date=?'); params.push(work_date); }
    if (hasCategory && category !== undefined)  { updates.push('category=?');  params.push(category); }

    if (hasCompletedAt && status === 'done' && !rec.completed_at) {
      updates.push('completed_at=?');
      params.push(completed_at || new Date().toISOString().slice(0, 19).replace('T', ' '));
    } else if (hasCompletedAt && completed_at) {
      updates.push('completed_at=?');
      params.push(completed_at);
    }

    if (updates.length > 0) {
      updates.push('updated_at=NOW()');
      params.push(id);
      await db.query(`UPDATE maintenance_records SET ${updates.join(', ')} WHERE id=?`, params);
    }

    // Update personnel
    if (personnel_ids !== undefined) {
      const ids = Array.isArray(personnel_ids)
        ? personnel_ids
        : String(personnel_ids).split(',').filter(Boolean);
      await db.query('DELETE FROM maintenance_record_personnel WHERE record_id=?', [id]);
      const toAssign = new Set([String(rec.created_by), ...ids.map(String)]);
      for (const uid of toAssign) {
        if (uid && uid !== 'undefined' && uid !== 'null') {
          await db.query(
            'INSERT IGNORE INTO maintenance_record_personnel (record_id, user_id) VALUES (?,?)',
            [id, parseInt(uid)]
          );
        }
      }
    }

    // Handle foto
    try {
      const [tables] = await db.query("SHOW TABLES LIKE 'maintenance_photos'");
      if (tables.length > 0 && req.files) {
        if (req.files.before?.length) await savePhotos(req.files.before, id, 'before');
        if (req.files.after?.length)  await savePhotos(req.files.after,  id, 'after');
      }
    } catch (e) { console.error('Photo error (non-fatal):', e.message); }

    // Log perubahan
    const changes = [];
    if (status   && status !== rec.status)     changes.push(`Status: ${rec.status} → ${status}`);
    if (priority && priority !== rec.priority) changes.push(`Prioritas: ${rec.priority} → ${priority}`);
    if (shift    && shift !== rec.shift)       changes.push(`Shift: ${rec.shift||'-'} → ${shift}`);

    try {
      const [logTables] = await db.query("SHOW TABLES LIKE 'maintenance_logs'");
      if (logTables.length > 0) {
        const logMsg = changes.length ? changes.join(' | ') : 'Data diperbarui';
        await db.query(
          'INSERT INTO maintenance_logs (record_id, user_id, message) VALUES (?,?,?)',
          [id, req.user.id, logMsg]
        );
      }
    } catch (e) { console.error('Log error (non-fatal):', e.message); }

    res.json({ message: 'Record diperbarui' });
  } catch (e) {
    console.error('[updateRecord]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.deleteRecord = async (req, res) => {
  try {
    const role = await getPersonnelRole(req.user.id);
    if (req.user.role !== 'admin' && role !== '4g3s' && role !== 'editor' && role !== 'admin') {
      return res.status(403).json({ message: 'Tidak memiliki akses untuk menghapus' });
    }

    try {
      const [tables] = await db.query("SHOW TABLES LIKE 'maintenance_photos'");
      if (tables.length > 0) {
        const [photos] = await db.query('SELECT filename FROM maintenance_photos WHERE record_id=?', [req.params.id]);
        for (const p of photos) {
          const filePath = path.join(__dirname, '../uploads/maintenance', p.filename);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
      }
    } catch (e) { console.error('Photo delete error (non-fatal):', e.message); }

    await db.query('DELETE FROM maintenance_records WHERE id=?', [req.params.id]);
    res.json({ message: 'Record dihapus' });
  } catch (e) {
    console.error('[deleteRecord]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

// ═══════════════════════════════════════════════════════════════════
// ANALYTICS — Updated with new card logic
// ═══════════════════════════════════════════════════════════════════

exports.analytics = async (req, res) => {
  try {
    const access = await canView(req.user.id, req.user.role);
    if (!access) return res.status(403).json({ message: 'Anda bukan personil maintenance' });

    const { from, to, personnel_id, type, months = 6 } = req.query;
    const trendMonths = Math.min(Math.max(parseInt(months) || 6, 1), 36);

    let where = 'WHERE 1=1';
    const params = [];

    if (from)         { where += ' AND DATE(mr.created_at) >= ?'; params.push(from); }
    if (to)           { where += ' AND DATE(mr.created_at) <= ?'; params.push(to); }
    if (type)         { where += ' AND mr.type=?';                params.push(type); }
    if (personnel_id) {
      where += ' AND EXISTS (SELECT 1 FROM maintenance_record_personnel mrp WHERE mrp.record_id=mr.id AND mrp.user_id=?)';
      params.push(personnel_id);
    }

    const [[summary]] = await db.query(`
      SELECT
        COUNT(*)                          AS total,
        SUM(mr.type='maintenance')        AS maintenance_count,
        SUM(mr.type='handling_problem')   AS handling_count,
        SUM(mr.status='done')             AS done_count,
        SUM(mr.status='in_progress')      AS progress_count,
        SUM(mr.status='pending')          AS pending_count,
        SUM(mr.priority='high')           AS high_count,
        SUM(mr.priority='medium')         AS medium_count,
        SUM(mr.priority='low')            AS low_count
      FROM maintenance_records mr
      ${where}
    `, params);

    const [byMachine] = await db.query(`
      SELECT m.name AS machine_name, m.machine_code, COUNT(*) AS c
      FROM maintenance_records mr
      JOIN machines m ON mr.machine_id = m.id
      ${where}
      GROUP BY mr.machine_id
      ORDER BY c DESC
      LIMIT 10
    `, params);

    const [byPersonnel] = await db.query(`
      SELECT u.name, u.id, COUNT(DISTINCT mr.id) AS c
      FROM maintenance_record_personnel mrp
      JOIN maintenance_records mr ON mrp.record_id = mr.id
      JOIN users u ON mrp.user_id = u.id
      ${where}
      GROUP BY mrp.user_id
      ORDER BY c DESC
    `, params);

    const [monthly] = await db.query(`
      SELECT DATE_FORMAT(mr.created_at, '%Y-%m') AS ym,
             COUNT(*) AS c,
             SUM(mr.type='handling_problem') AS problems
      FROM maintenance_records mr
      WHERE mr.created_at >= DATE_SUB(NOW(), INTERVAL ? MONTH)
      GROUP BY ym
      ORDER BY ym ASC
    `, [trendMonths]);

    const [timeline] = await db.query(`
      SELECT mr.id, mr.type, mr.title, mr.status, mr.priority, mr.created_at,
             m.name AS machine_name, u.name AS created_by_name
      FROM maintenance_records mr
      LEFT JOIN machines m ON mr.machine_id = m.id
      LEFT JOIN users u ON mr.created_by = u.id
      ORDER BY mr.created_at DESC
      LIMIT 10
    `);

    // ── Top 5 mesin paling banyak MAINTENANCE (bukan handling) ─────
    const [topMaintenanceMachines] = await db.query(`
      SELECT m.id, m.name, m.machine_code, COUNT(*) AS maintenance_count
      FROM maintenance_records mr
      JOIN machines m ON mr.machine_id = m.id
      WHERE mr.type = 'maintenance'
      GROUP BY mr.machine_id
      ORDER BY maintenance_count DESC
      LIMIT 5
    `);

    // ── Mesin sering bermasalah: >5x dari HANDLING (bukan maintenance) ──
    const [topProblemMachines] = await db.query(`
      SELECT m.id, m.name, m.machine_code, COUNT(*) AS problem_count
      FROM maintenance_records mr
      JOIN machines m ON mr.machine_id = m.id
      WHERE mr.type = 'handling_problem'
        AND mr.machine_id IS NOT NULL
        AND mr.created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY mr.machine_id
      HAVING problem_count > 5
      ORDER BY problem_count DESC
    `);

    const [topPersonnel] = await db.query(`
      SELECT u.name, COUNT(DISTINCT mr.id) AS handling_count
      FROM maintenance_record_personnel mrp
      JOIN maintenance_records mr ON mrp.record_id = mr.id
      JOIN users u ON mrp.user_id = u.id
      WHERE mr.type = 'handling_problem'
      GROUP BY mrp.user_id
      ORDER BY handling_count DESC
      LIMIT 5
    `);

    // ── Mesin belum pernah di-maintenance (looping logic) ──────────
    // Ambil semua mesin aktif
    const [allMachines] = await db.query(`
      SELECT m.id, m.name, m.machine_code, m.location
      FROM machines m
      WHERE m.status = 'active'
      ORDER BY m.id ASC
    `);

    // Mesin yg sudah pernah di-maintenance
    const [maintainedMachines] = await db.query(`
      SELECT DISTINCT mr.machine_id,
             MIN(mr.created_at) AS first_maintenance
      FROM maintenance_records mr
      WHERE mr.type = 'maintenance'
        AND mr.machine_id IS NOT NULL
      GROUP BY mr.machine_id
      ORDER BY first_maintenance ASC
    `);

    const maintainedIds = new Set(maintainedMachines.map(m => m.machine_id));
    let neverMaintained = allMachines.filter(m => !maintainedIds.has(m.id));

    // Jika semua sudah pernah di-maintenance, tampilkan mesin yang
    // pertama kali di-maintenance (paling lama tidak di-maintenance)
    let neverMaintainedNote = null;
    if (neverMaintained.length === 0 && allMachines.length > 0) {
      // Ambil mesin yang paling lama terakhir di-maintenance
      const [oldestMaintained] = await db.query(`
        SELECT m.id, m.name, m.machine_code, m.location,
               MAX(mr.created_at) AS last_maintenance
        FROM machines m
        JOIN maintenance_records mr ON mr.machine_id = m.id
        WHERE m.status = 'active' AND mr.type = 'maintenance'
        GROUP BY m.id
        ORDER BY last_maintenance ASC
        LIMIT 5
      `);
      neverMaintained = oldestMaintained;
      neverMaintainedNote = 'all_maintained'; // flag untuk frontend
    }

    res.json({
      summary, byMachine, byPersonnel, monthly,
      timeline, neverMaintained, neverMaintainedNote,
      topProblemMachines, topMaintenanceMachines,
      topPersonnel, trendMonths
    });
  } catch (e) {
    console.error('[analytics]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

// ─── EXPORT CSV ────────────────────────────────────────────────────
exports.exportRecords = async (req, res) => {
  try {
    const { from, to, personnel_id, type, machine_id, status } = req.query;
    let where = 'WHERE 1=1';
    const params = [];

    if (from)         { where += ' AND DATE(mr.created_at) >= ?'; params.push(from); }
    if (to)           { where += ' AND DATE(mr.created_at) <= ?'; params.push(to); }
    if (type)         { where += ' AND mr.type=?';                params.push(type); }
    if (machine_id)   { where += ' AND mr.machine_id=?';          params.push(machine_id); }
    if (status)       { where += ' AND mr.status=?';              params.push(status); }
    if (personnel_id) {
      where += ' AND EXISTS (SELECT 1 FROM maintenance_record_personnel mrp WHERE mrp.record_id=mr.id AND mrp.user_id=?)';
      params.push(personnel_id);
    }

    const [rows] = await db.query(`
      SELECT
        mr.id, mr.type, mr.title, mr.description,
        mr.status, mr.priority, mr.shift, mr.sqmpest, mr.work_date,
        mr.category,
        m.name AS machine_name, m.machine_code, m.location,
        ms.start_date AS scheduled_date,
        u.name AS created_by,
        GROUP_CONCAT(DISTINCT p.name ORDER BY p.name SEPARATOR ', ') AS personnel,
        mr.completed_at, mr.notes, mr.created_at
      FROM maintenance_records mr
      LEFT JOIN machines m ON mr.machine_id = m.id
      LEFT JOIN machine_schedules ms ON mr.schedule_id = ms.id
      LEFT JOIN users u ON mr.created_by = u.id
      LEFT JOIN maintenance_record_personnel mrp ON mrp.record_id = mr.id
      LEFT JOIN users p ON mrp.user_id = p.id
      ${where}
      GROUP BY mr.id
      ORDER BY mr.created_at DESC
    `, params);

    res.json(rows);
  } catch (e) {
    console.error('[exportRecords]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

// ─── EXPORT PDF ────────────────────────────────────────────────────
exports.exportPDF = async (req, res) => {
  try {
    if (!PDFDocument) {
      return res.status(500).json({ message: 'pdfkit tidak terinstall' });
    }

    const { from, to, type, status, machine_id, personnel_id } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (from)         { where += ' AND DATE(mr.created_at) >= ?'; params.push(from); }
    if (to)           { where += ' AND DATE(mr.created_at) <= ?'; params.push(to); }
    if (type)         { where += ' AND mr.type=?';                params.push(type); }
    if (status)       { where += ' AND mr.status=?';              params.push(status); }
    if (machine_id)   { where += ' AND mr.machine_id=?';          params.push(machine_id); }
    if (personnel_id) {
      where += ' AND EXISTS (SELECT 1 FROM maintenance_record_personnel mrp WHERE mrp.record_id=mr.id AND mrp.user_id=?)';
      params.push(personnel_id);
    }

    const [rows] = await db.query(`
      SELECT mr.*,
             m.name AS machine_name, m.machine_code, m.location,
             u.name AS created_by_name,
             GROUP_CONCAT(DISTINCT p.name ORDER BY p.name SEPARATOR ', ') AS personnel_names
      FROM maintenance_records mr
      LEFT JOIN machines m ON mr.machine_id = m.id
      LEFT JOIN users u ON mr.created_by = u.id
      LEFT JOIN maintenance_record_personnel mrp ON mrp.record_id = mr.id
      LEFT JOIN users p ON mrp.user_id = p.id
      ${where}
      GROUP BY mr.id
      ORDER BY mr.created_at DESC
    `, params);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Tidak ada data untuk diexport' });
    }

    let photosByRecord = {};
    try {
      const [photosAll] = await db.query(
        `SELECT * FROM maintenance_photos WHERE record_id IN (?) ORDER BY record_id, type, created_at`,
        [rows.map(r => r.id)]
      );
      for (const p of photosAll) {
        if (!photosByRecord[p.record_id]) photosByRecord[p.record_id] = { before: [], after: [] };
        if (p.type === 'before') photosByRecord[p.record_id].before.push(p);
        else if (p.type === 'after') photosByRecord[p.record_id].after.push(p);
      }
    } catch (e) { console.error('Photo fetch error (non-fatal):', e.message); }

    const typeLabel = type === 'maintenance' ? 'MAINTENANCE'
                    : type === 'handling_problem' ? 'HANDLING'
                    : 'MAINTENANCE & HANDLING';
    const filePrefix = type === 'maintenance' ? 'maintenance'
                     : type === 'handling_problem' ? 'handling'
                     : 'maintenance_handling';

    const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}_${new Date().toISOString().slice(0,10)}.pdf"`);
    doc.pipe(res);

    const PAGE_W   = doc.page.width;
    const PAGE_H   = doc.page.height;
    const MARGIN   = 50;
    const COL_LEFT = MARGIN;
    const COL_VALS = 175;
    const TEXT_W   = 250;   // lebar teks kiri (label + value)
    const PHOTO_X  = COL_LEFT + TEXT_W + 16; // mulai kolom foto (kanan)
    const PHOTO_W  = PAGE_W - MARGIN - PHOTO_X; // lebar area foto
    const ROW_H    = 15;

    const ensureSpace = (needed = 120) => {
      if (doc.y + needed > PAGE_H - MARGIN) doc.addPage();
    };

    // ── Header halaman ─────────────────────────────────────────────
    const drawPageHeader = () => {
      doc.rect(MARGIN, MARGIN - 10, PAGE_W - MARGIN * 2, 36).fillAndStroke('#1a4b8c', '#1a4b8c');
      doc.fillColor('#ffffff').fontSize(16).font('Helvetica-Bold')
         .text(`LAPORAN ${typeLabel}`, MARGIN, MARGIN - 2, { width: PAGE_W - MARGIN * 2, align: 'center' });
      doc.fillColor('#000000');
    };
    drawPageHeader();
    doc.moveDown(0.5);
    doc.fontSize(9).font('Helvetica').fillColor('#555555')
       .text(`Dicetak: ${new Date().toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' })}   Total: ${rows.length} record`, { align: 'center' });
    doc.fillColor('#000000').moveDown(1);

    // ── Fungsi gambar border per record ───────────────────────────
    const drawRecord = (rec, photos) => {
      const hasPhotos = photos.before.length > 0 || photos.after.length > 0;
      // Estimasi tinggi minimal
      const minH = hasPhotos ? 200 : 130;
      ensureSpace(minH);

      const boxTop = doc.y;
      const boxX   = MARGIN - 4;
      const boxW   = PAGE_W - MARGIN * 2 + 8;

      // ── Header record (judul) ───────────────────────────────────
      const headerH = 22;
      doc.rect(boxX, boxTop, boxW, headerH).fillAndStroke('#e8f0fe', '#c5d5f5');
      const typeLabel = rec.type === 'maintenance' ? '[MAINTENANCE]' : '[HANDLING]';
      doc.fillColor('#1a4b8c').fontSize(10).font('Helvetica-Bold')
         .text(`${typeLabel}  ${rec.title || 'Tanpa Judul'}`, boxX + 6, boxTop + 6, { width: boxW - 12 });
      doc.fillColor('#000000');

      let infoY = boxTop + headerH + 6;

      // ── Info fields (kiri) ─────────────────────────────────────
      const fields = [
        ['Mesin',     rec.machine_name ? `${rec.machine_name} (${rec.machine_code || ''})` : 'Non-Machine'],
        ['Lokasi',    rec.location || '—'],
        ['Status',    (rec.status || '—').toUpperCase()],
        ['Prioritas', (rec.priority || '—').toUpperCase()],
        ['Shift',     rec.shift || '—'],
        ['SQMPEST',   rec.sqmpest || '—'],
        ['Kategori',  rec.category || '—'],
        ['Personil',  rec.personnel_names || '—'],
        ['Tgl Kerja', rec.work_date ? new Date(rec.work_date).toLocaleDateString('id-ID') : '—'],
        ['Dibuat',    new Date(rec.created_at).toLocaleDateString('id-ID')],
        ['Selesai',   rec.completed_at ? new Date(rec.completed_at).toLocaleDateString('id-ID') : '—'],
      ].filter(([,v]) => v && v !== '—' || true); // keep all

      const maxInfoY = infoY;
      for (const [label, value] of fields) {
        // Draw alternating row bg
        doc.rect(boxX, infoY - 1, TEXT_W + 6, ROW_H + 1).fillAndStroke(
          fields.indexOf([label, value]) % 2 === 0 ? '#fafafa' : '#ffffff', '#ffffff'
        );
        doc.fillColor('#555555').fontSize(8).font('Helvetica-Bold')
           .text(label + ':', COL_LEFT, infoY, { width: COL_VALS - COL_LEFT - 2, lineBreak: false });
        doc.fillColor('#111111').font('Helvetica')
           .text(value, COL_VALS, infoY, { width: TEXT_W - (COL_VALS - COL_LEFT) + 6, lineBreak: false });
        infoY += ROW_H;
      }

      // ── Deskripsi & Catatan ────────────────────────────────────
      if (rec.description) {
        doc.fillColor('#555555').fontSize(8).font('Helvetica-Bold')
           .text('Deskripsi:', COL_LEFT, infoY);
        infoY += 11;
        doc.fillColor('#111111').font('Helvetica').fontSize(8)
           .text(rec.description, COL_LEFT, infoY, { width: TEXT_W + 6, lineBreak: true });
        infoY = doc.y + 4;
      }
      if (rec.notes) {
        doc.fillColor('#555555').fontSize(8).font('Helvetica-Bold')
           .text('Catatan:', COL_LEFT, infoY);
        infoY += 11;
        doc.fillColor('#111111').font('Helvetica').fontSize(8)
           .text(rec.notes, COL_LEFT, infoY, { width: TEXT_W + 6, lineBreak: true });
        infoY = doc.y + 4;
      }
      doc.fillColor('#000000');

      // ── Foto (kolom KANAN) ─────────────────────────────────────
      let photoY = boxTop + headerH + 6;
      if (hasPhotos) {
        const imgW  = Math.min(100, (PHOTO_W - 8) / 2);
        const imgH  = 80;
        const gap   = 6;
        const allPhotos = [
          ...photos.before.map(p => ({ ...p, lbl: 'Sebelum' })),
          ...photos.after.map(p => ({ ...p, lbl: 'Sesudah' })),
        ];

        doc.fillColor('#1a4b8c').fontSize(8).font('Helvetica-Bold')
           .text('Dokumentasi Foto', PHOTO_X, photoY);
        photoY += 13;

        let imgX = PHOTO_X;
        let curLbl = null;
        for (const photo of allPhotos) {
          if (photo.lbl !== curLbl) {
            if (imgX > PHOTO_X) { photoY += imgH + gap + 4; imgX = PHOTO_X; }
            doc.fillColor('#888888').fontSize(7).font('Helvetica-Bold')
               .text(photo.lbl + ':', PHOTO_X, photoY);
            photoY += 10;
            imgX = PHOTO_X;
            curLbl = photo.lbl;
          }
          const imgPath = path.join(__dirname, '../uploads/maintenance', photo.filename);
          if (fs.existsSync(imgPath)) {
            if (imgX + imgW > PAGE_W - MARGIN + 4) { imgX = PHOTO_X; photoY += imgH + gap; }
            try {
              doc.image(imgPath, imgX, photoY, { fit: [imgW, imgH] });
              // border foto
              doc.rect(imgX, photoY, imgW, imgH).stroke('#cccccc');
            } catch {}
            imgX += imgW + gap;
          }
        }
        photoY += imgH + gap;
      }

      const boxBottom = Math.max(infoY, photoY) + 6;

      // ── Border keseluruhan record ──────────────────────────────
      doc.rect(boxX, boxTop, boxW, boxBottom - boxTop).stroke('#c5d5f5');

      doc.y = boxBottom + 8;
    };

    // ── Render semua records ───────────────────────────────────────
    for (const rec of rows) {
      const photos = photosByRecord[rec.id] || { before: [], after: [] };
      drawRecord(rec, photos);
    }

    doc.end();
  } catch (e) {
    console.error('[exportPDF]', e);
    if (!res.headersSent) res.status(500).json({ message: 'Gagal generate PDF: ' + e.message });
  }
};

// ═══════════════════════════════════════════════════════════════════
// SHIFT CALENDAR
// ═══════════════════════════════════════════════════════════════════

exports.listShiftCalendar = async (req, res) => {
  try {
    const { year, month } = req.query;
    let where = 'WHERE 1=1';
    const params = [];

    if (year && month) {
      const pad = String(month).padStart(2, '0');
      where += ` AND date_shift LIKE ?`;
      params.push(`%/${pad}/${year}-%`);
    }

    const [rows] = await db.query(
      `SELECT id, date_shift, shfgroup FROM groupcal ${where} ORDER BY date_shift ASC`,
      params
    );
    res.json(rows);
  } catch (e) {
    console.error('[listShiftCalendar]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.createShiftCalendar = async (req, res) => {
  try {
    const { date_shift, shfgroup } = req.body;
    if (!date_shift || !shfgroup) {
      return res.status(400).json({ message: 'date_shift dan shfgroup wajib' });
    }
    if (!['A','B','C','D'].includes(shfgroup)) {
      return res.status(400).json({ message: 'shfgroup harus A/B/C/D' });
    }
    await db.query(
      `INSERT INTO groupcal (date_shift, shfgroup) VALUES (?,?) ON DUPLICATE KEY UPDATE shfgroup = VALUES(shfgroup)`,
      [date_shift, shfgroup]
    );
    res.status(201).json({ message: 'Data shift disimpan' });
  } catch (e) {
    console.error('[createShiftCalendar]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.bulkCreateShiftCalendar = async (req, res) => {
  try {
    const { entries } = req.body;
    if (!Array.isArray(entries) || !entries.length) {
      return res.status(400).json({ message: 'entries harus array' });
    }

    let inserted = 0;
    for (const { date_shift, shfgroup } of entries) {
      if (!date_shift || !shfgroup) continue;
      try {
        await db.query(
          `INSERT INTO groupcal (date_shift, shfgroup) VALUES (?,?) ON DUPLICATE KEY UPDATE shfgroup = VALUES(shfgroup)`,
          [date_shift, shfgroup]
        );
        inserted++;
      } catch { /* skip invalid row */ }
    }
    res.json({ message: `${inserted} data shift disimpan` });
  } catch (e) {
    console.error('[bulkCreateShiftCalendar]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.deleteShiftCalendar = async (req, res) => {
  try {
    await db.query('DELETE FROM groupcal WHERE id=?', [req.params.id]);
    res.json({ message: 'Data shift dihapus' });
  } catch (e) {
    console.error('[deleteShiftCalendar]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};
// ═══════════════════════════════════════════════════════════════════
// SLA MAINTENANCE — Jadwal kelewat tanpa pengerjaan
// ═══════════════════════════════════════════════════════════════════

// exports.getSLAMaintenance = async (req, res) => {
//   try {
//     const { days = 30, machine_id } = req.query;
//     const dayNum = parseInt(days) || 30;

//     // ── 1. Jadwal machine_schedules yang kelewat & belum ada record ──
//     // Pakai machine_schedules + machines (sama seperti listSchedules)
//     let whereOld = `WHERE COALESCE(ms.start_date, ms.scheduled_at) < CURDATE()
//         AND ms.status IN ('scheduled','in_progress')
//         AND NOT EXISTS (
//           SELECT 1 FROM maintenance_records mr WHERE mr.schedule_id = ms.id
//         )`;
//     const paramsOld = [];
//     if (machine_id) { whereOld += ' AND ms.machine_id = ?'; paramsOld.push(machine_id); }

//     const [overdueOld] = await db.query(`
//       SELECT
//         ms.id                                               AS schedule_id,
//         COALESCE(ms.start_date, ms.scheduled_at)           AS scheduled_at,
//         ms.notes                                            AS schedule_notes,
//         ms.status                                           AS schedule_status,
//         ms.created_at                                       AS schedule_created_at,
//         m.id                                                AS machine_id,
//         m.name                                             AS machine_name,
//         m.machine_code,
//         m.location,
//         DATEDIFF(CURDATE(), COALESCE(ms.start_date, ms.scheduled_at)) AS days_overdue,
//         ub.name                                            AS created_by_name,
//         up.name                                            AS pic_name
//       FROM machine_schedules ms
//       JOIN  machines m  ON ms.machine_id   = m.id
//       LEFT JOIN users ub ON ms.created_by  = ub.id
//       LEFT JOIN users up ON ms.pic_user_id = up.id
//       ${whereOld}
//       ORDER BY days_overdue DESC
//     `, paramsOld).catch(() => [[]]).then(r => Array.isArray(r[0]) ? r[0] : (r || []));

//     // ── 2. Jadwal maintenance_schedules yang kelewat & belum ada record ──
//     // maintenance_schedules.machine_id → machines (no FK defined, same machine table)
//     let whereNew = `WHERE ms.scheduled_at < CURDATE()
//         AND NOT EXISTS (
//           SELECT 1 FROM maintenance_records mr
//           WHERE mr.schedule_id = ms.id
//         )`;
//     const paramsNew = [];
//     if (machine_id) { whereNew += ' AND ms.machine_id = ?'; paramsNew.push(machine_id); }

//     const [overdueNew] = await db.query(`
//       SELECT
//         ms.id           AS schedule_id,
//         ms.scheduled_at,
//         ms.notes        AS schedule_notes,
//         ms.created_at   AS schedule_created_at,
//         m.id            AS machine_id,
//         m.name          AS machine_name,
//         m.machine_code,
//         m.location,
//         DATEDIFF(CURDATE(), ms.scheduled_at) AS days_overdue,
//         u.name          AS created_by_name,
//         NULL            AS pic_name,
//         NULL            AS schedule_status
//       FROM maintenance_schedules ms
//       LEFT JOIN machines m ON ms.machine_id = m.id
//       LEFT JOIN users u   ON ms.created_by  = u.id
//       ${whereNew}
//       ORDER BY days_overdue DESC
//     `, paramsNew).catch(() => [[]]).then(r => Array.isArray(r[0]) ? r[0] : (r || []));

//     // ── 3. Stats ────────────────────────────────────────────────────
//     // Total jadwal machine_schedules dalam N hari terakhir
//     const [[{ total: totalSched }]] = await db.query(
//       `SELECT COUNT(*) AS total FROM machine_schedules
//        WHERE COALESCE(start_date, scheduled_at) >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`,
//       [dayNum]
//     ).catch(() => [[{ total: 0 }]]);

//     const [[{ done: doneSched }]] = await db.query(
//       `SELECT COUNT(*) AS done FROM machine_schedules ms
//        WHERE COALESCE(ms.start_date, ms.scheduled_at) >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
//          AND EXISTS (SELECT 1 FROM maintenance_records mr WHERE mr.schedule_id = ms.id)`,
//       [dayNum]
//     ).catch(() => [[{ done: 0 }]]);

//     const totalCount = +totalSched || 0;
//     const doneCount  = +doneSched  || 0;
//     const overdueCount = overdueOld.length + overdueNew.length;
//     const slaRate = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 100;

//     // ── 4. Mesin aktif tanpa maintenance >30 hari ───────────────────
//     // JOIN ke machines (bukan maintenance_machines) — sama seperti maintenance_records
//     const [neverRows] = await db.query(`
//       SELECT
//         m.id, m.name, m.machine_code AS code, m.location,
//         MAX(mr.work_date)                       AS last_maintenance,
//         DATEDIFF(CURDATE(), MAX(mr.work_date))  AS days_since_last,
//         COUNT(mr.id)                            AS total_records
//       FROM machines m
//       LEFT JOIN maintenance_records mr
//              ON mr.machine_id = m.id AND mr.status = 'done'
//       WHERE m.status = 'active'
//       GROUP BY m.id, m.name, m.machine_code, m.location
//       HAVING MAX(mr.work_date) IS NULL
//           OR DATEDIFF(CURDATE(), MAX(mr.work_date)) > 30
//       ORDER BY (MAX(mr.work_date) IS NULL) DESC,
//                DATEDIFF(CURDATE(), MAX(mr.work_date)) DESC
//     `).catch(() => [[]]).then(r => Array.isArray(r[0]) ? r[0] : (r || []));

//     res.json({
//       overdue_schedules: overdueNew,
//       overdue_old:       overdueOld,
//       never_maintained:  neverRows,
//       stats: {
//         total_schedules:        totalCount,
//         done_count:             doneCount,
//         overdue_count:          overdueCount,
//         sla_rate:               slaRate,
//         never_maintained_count: neverRows.length,
//       }
//     });
//   } catch (e) {
//     console.error('[getSLAMaintenance]', e);
//     res.status(500).json({ message: 'Server error: ' + e.message });
//   }
// };

exports.getSLAMaintenance = async (req, res) => {
  try {
    const { days = 30, machine_id } = req.query;
    const dayNum = parseInt(days) || 30;

    // 1. Jadwal machine_schedules yang kelewat
    let whereOld = `WHERE COALESCE(ms.start_date, ms.scheduled_at) < CURDATE()
        AND ms.status IN ('scheduled','in_progress')
        AND NOT EXISTS (
          SELECT 1 FROM maintenance_records mr WHERE mr.schedule_id = ms.id
        )`;
    const paramsOld = [];
    if (machine_id) { whereOld += ' AND ms.machine_id = ?'; paramsOld.push(machine_id); }

    const overdueOld = await db.query(`
      SELECT
        ms.id AS schedule_id,
        COALESCE(ms.start_date, ms.scheduled_at) AS scheduled_at,
        ms.notes AS schedule_notes,
        ms.status AS schedule_status,
        ms.created_at AS schedule_created_at,
        m.id AS machine_id,
        m.name AS machine_name,
        m.machine_code,
        m.location,
        DATEDIFF(CURDATE(), COALESCE(ms.start_date, ms.scheduled_at)) AS days_overdue,
        ub.name AS created_by_name,
        up.name AS pic_name
      FROM machine_schedules ms
      JOIN  machines m  ON ms.machine_id   = m.id
      LEFT JOIN users ub ON ms.created_by  = ub.id
      LEFT JOIN users up ON ms.pic_user_id = up.id
      ${whereOld}
      ORDER BY days_overdue DESC
    `, paramsOld)
      .then(([rows]) => rows)   // langsung ambil rows
      .catch(() => []);          // fallback array kosong

    // 2. Jadwal maintenance_schedules yang kelewat
    let whereNew = `WHERE ms.scheduled_at < CURDATE()
        AND NOT EXISTS (
          SELECT 1 FROM maintenance_records mr WHERE mr.schedule_id = ms.id
        )`;
    const paramsNew = [];
    if (machine_id) { whereNew += ' AND ms.machine_id = ?'; paramsNew.push(machine_id); }

    const overdueNew = await db.query(`
      SELECT
        ms.id AS schedule_id,
        ms.scheduled_at,
        ms.notes AS schedule_notes,
        ms.created_at AS schedule_created_at,
        m.id AS machine_id,
        m.name AS machine_name,
        m.machine_code,
        m.location,
        DATEDIFF(CURDATE(), ms.scheduled_at) AS days_overdue,
        u.name AS created_by_name,
        NULL AS pic_name,
        NULL AS schedule_status
      FROM maintenance_schedules ms
      LEFT JOIN machines m ON ms.machine_id = m.id
      LEFT JOIN users u   ON ms.created_by  = u.id
      ${whereNew}
      ORDER BY days_overdue DESC
    `, paramsNew)
      .then(([rows]) => rows)
      .catch(() => []);

    // 3. Stats SLA
    const [totalRow] = await db.query(
      `SELECT COUNT(*) AS total FROM machine_schedules
       WHERE COALESCE(start_date, scheduled_at) >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`,
      [dayNum]
    ).catch(() => [[{ total: 0 }]]);
    const totalSched = totalRow?.[0]?.total ?? 0;

    const [doneRow] = await db.query(
      `SELECT COUNT(*) AS done FROM machine_schedules ms
       WHERE COALESCE(ms.start_date, ms.scheduled_at) >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
         AND EXISTS (SELECT 1 FROM maintenance_records mr WHERE mr.schedule_id = ms.id)`,
      [dayNum]
    ).catch(() => [[{ done: 0 }]]);
    const doneSched = doneRow?.[0]?.done ?? 0;

    // 4. Mesin tanpa maintenance >30 hari
    const neverRows = await db.query(`
      SELECT
        m.id, m.name, m.machine_code AS code, m.location,
        MAX(mr.work_date) AS last_maintenance,
        DATEDIFF(CURDATE(), MAX(mr.work_date)) AS days_since_last,
        COUNT(mr.id) AS total_records
      FROM machines m
      LEFT JOIN maintenance_records mr
             ON mr.machine_id = m.id AND mr.status = 'done'
      WHERE m.status = 'active'
      GROUP BY m.id, m.name, m.machine_code, m.location
      HAVING MAX(mr.work_date) IS NULL
          OR DATEDIFF(CURDATE(), MAX(mr.work_date)) > 30
      ORDER BY (MAX(mr.work_date) IS NULL) DESC,
               DATEDIFF(CURDATE(), MAX(mr.work_date)) DESC
    `)
      .then(([rows]) => rows)
      .catch(() => []);

    // Hitung dengan aman (pakai optional chaining / default 0 untuk panjang)
    const safeLength = (arr) => (arr || []).length;

    res.json({
      overdue_schedules: overdueNew,
      overdue_old:       overdueOld,
      never_maintained:  neverRows,
      stats: {
        total_schedules:        +totalSched,
        done_count:             +doneSched,
        overdue_count:          safeLength(overdueNew) + safeLength(overdueOld),
        sla_rate:               totalSched > 0 ? Math.round((doneSched / totalSched) * 100) : 100,
        never_maintained_count: safeLength(neverRows),
      }
    });
  } catch (e) {
    console.error('[getSLAMaintenance]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};


// ─── Get SQMPEST Variants from settings ───────────────────────────
exports.getSqmpestVariants = async (req, res) => {
  try {
    const [[row]] = await db.query(
      `SELECT value FROM settings WHERE \`key\` = 'sqmpest_variants' LIMIT 1`
    ).catch(() => [[null]]);
    const variants = row?.value
      ? row.value.split(',').map(s => s.trim()).filter(Boolean)
      : ['Safety','Quality','Maintenance','Productivity','Environment','Standardization','Technology'];
    res.json({ variants });
  } catch (e) {
    console.error('[getSqmpestVariants]', e);
    res.json({ variants: [] });
  }
};
