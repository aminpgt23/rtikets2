// routes/maintenance.permitted.js
// Admin mengelola user mana saja yang boleh input maintenance

const express = require('express');
const router  = express.Router();
const db      = require('../config/db');
const auth    = require('../middleware/auth');

/* GET /api/maintenance/permitted-users
   Kembalikan daftar user yang punya izin maintenance di workspace ini */
router.get('/', auth(), async (req, res) => {
  const wid = req.user.workspace_id || 1;
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.role, u.nip
       FROM maintenance_permitted_users mpu
       JOIN users u ON u.id = mpu.user_id
       WHERE mpu.workspace_id = ?
       ORDER BY u.name ASC`,
      [wid]
    );
    res.json(rows);
  } catch (e) {
    console.error('[GET permitted-users]', e);
    res.status(500).json({ message: 'Server error', detail: e.message });
  }
});

/* PUT /api/maintenance/permitted-users — admin only
   Body: { user_ids: [1, 3, 5] }
   Mengganti seluruh daftar izin untuk workspace ini */
router.put('/', auth('admin'), async (req, res) => {
  const { user_ids } = req.body;
  if (!Array.isArray(user_ids))
    return res.status(400).json({ message: 'user_ids harus berupa array' });

  const wid = req.user.workspace_id || 1;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Hapus semua izin lama untuk workspace ini
    await conn.query(
      'DELETE FROM maintenance_permitted_users WHERE workspace_id = ?',
      [wid]
    );
    // Insert izin baru
    if (user_ids.length > 0) {
      const values = user_ids.map(uid => [wid, uid]);
      await conn.query(
        'INSERT IGNORE INTO maintenance_permitted_users (workspace_id, user_id) VALUES ?',
        [values]
      );
    }
    await conn.commit();
    res.json({ ok: true, count: user_ids.length });
  } catch (e) {
    await conn.rollback();
    console.error('[PUT permitted-users]', e);
    res.status(500).json({ message: 'Server error', detail: e.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
