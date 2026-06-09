// routes/maintenance.machines.js
// Kelola daftar mesin — admin bisa CRUD, semua user login bisa GET

const express = require('express');
const router  = express.Router();
const db      = require('../config/db');
const auth    = require('../middleware/auth');

/* GET /api/maintenance/machines — semua user login */
router.get('/', auth(), async (req, res) => {
  const wid = req.user.workspace_id || 1;
  try {
    const [rows] = await db.query(
      'SELECT * FROM maintenance_machines WHERE workspace_id = ? ORDER BY name ASC',
      [wid]
    );
    res.json(rows);
  } catch (e) {
    console.error('[GET machines]', e);
    res.status(500).json({ message: 'Server error', detail: e.message });
  }
});

/* POST /api/maintenance/machines — admin only */
router.post('/', auth('admin'), async (req, res) => {
  const { name, code, location, description } = req.body;
  if (!name) return res.status(400).json({ message: 'Nama mesin wajib diisi' });
  const wid = req.user.workspace_id || 1;
  try {
    const [result] = await db.query(
      `INSERT INTO maintenance_machines
       (workspace_id, name, code, location, description, created_at, updated_at)
       VALUES (?,?,?,?,?,NOW(),NOW())`,
      [wid, name, code || null, location || null, description || null]
    );
    const [[row]] = await db.query(
      'SELECT * FROM maintenance_machines WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(row);
  } catch (e) {
    console.error('[POST machine]', e);
    res.status(500).json({ message: 'Server error', detail: e.message });
  }
});

/* PUT /api/maintenance/machines/:id — admin only */
router.put('/:id', auth('admin'), async (req, res) => {
  const { name, code, location, description } = req.body;
  const wid = req.user.workspace_id || 1;
  try {
    const [result] = await db.query(
      `UPDATE maintenance_machines
       SET name=?, code=?, location=?, description=?, updated_at=NOW()
       WHERE id=? AND workspace_id=?`,
      [name, code || null, location || null, description || null, req.params.id, wid]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ message: 'Mesin tidak ditemukan' });
    res.json({ ok: true });
  } catch (e) {
    console.error('[PUT machine]', e);
    res.status(500).json({ message: 'Server error' });
  }
});

/* DELETE /api/maintenance/machines/:id — admin only */
router.delete('/:id', auth('admin'), async (req, res) => {
  const wid = req.user.workspace_id || 1;
  try {
    const [result] = await db.query(
      'DELETE FROM maintenance_machines WHERE id=? AND workspace_id=?',
      [req.params.id, wid]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ message: 'Mesin tidak ditemukan' });
    res.json({ ok: true });
  } catch (e) {
    console.error('[DELETE machine]', e);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

/* GET /api/maintenance/machines/:id/checklists — semua user login */
router.get('/:id/checklists', auth(), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM machine_checklists WHERE machine_id = ? ORDER BY id ASC',
      [req.params.id]
    );
    res.json(rows);
  } catch (e) {
    console.error('[GET checklists]', e);
    res.status(500).json({ message: 'Server error' });
  }
});

/* POST /api/maintenance/machines/:id/checklists — admin only */
router.post('/:id/checklists', auth('admin'), async (req, res) => {
  const { checklists } = req.body;
  const machineId = req.params.id;
  try {
    await db.query('DELETE FROM machine_checklists WHERE machine_id = ?', [machineId]);
    if (checklists && checklists.length > 0) {
      for (const cl of checklists) {
        await db.query(
          'INSERT INTO machine_checklists (machine_id, item_name, is_required) VALUES (?, ?, ?)',
          [machineId, cl.item_name, cl.is_required !== false]
        );
      }
    }
    res.json({ ok: true });
  } catch (e) {
    console.error('[POST checklists]', e);
    res.status(500).json({ message: 'Server error' });
  }
});
