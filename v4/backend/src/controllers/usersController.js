const db     = require('../config/db');
const bcrypt = require('bcryptjs');

exports.list = async (req, res) => {
  try {
    const { q, role, status, page = 1, limit = 15 } = req.query;
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1'; const params = [];
    if (q) { where += ' AND (name LIKE ? OR nip LIKE ? OR email LIKE ?)'; const l = `%${q}%`; params.push(l, l, l); }
    if (role)   { where += ' AND role=?';   params.push(role); }
    if (status) { where += ' AND status=?'; params.push(status); }

    const [[{ total }]] = await db.query(`SELECT COUNT(*) total FROM users ${where}`, params);
    const [rows] = await db.query(
      `SELECT id,nip,name,email,no_wa,role,status,created_at,
       (SELECT COUNT(*) FROM tickets WHERE created_by=users.id) ticket_count
       FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, +limit, +offset]
    );
    res.json({ rows, total: +total, page: +page, pages: Math.ceil(total / limit) });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.executors = async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id,nip,name,email,no_wa FROM users WHERE role IN ('executor','admin') AND status='active' ORDER BY name`
    );
    res.json(rows);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.getById = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id,nip,name,email,no_wa,role,status,created_at FROM users WHERE id=?', [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'User not found' });
    res.json(rows[0]);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.create = async (req, res) => {
  try {
    const { nip, name, email, no_wa, password, role, status } = req.body;
    if (!nip || !name || !password) return res.status(400).json({ message: 'NIP, name and password required' });
    const hash = await bcrypt.hash(password, 10);
    const [r] = await db.query(
      'INSERT INTO users (nip,name,email,no_wa,password,role,status) VALUES (?,?,?,?,?,?,?)',
      [nip, name, email || '', no_wa || '', hash, role || 'user', status || 'active']
    );
    res.status(201).json({ message: 'User created', id: r.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'NIP already exists' });
    console.error(e); res.status(500).json({ message: 'Server error' });
  }
};

// exports.update = async (req, res) => {
//   try {
//     const { name, email, no_wa, password, role, status } = req.body;
//     const { id } = req.params;
//     const [rows] = await db.query('SELECT * FROM users WHERE id=?', [id]);
//     if (!rows.length) return res.status(404).json({ message: 'User not found' });
//     const user = rows[0];
//     let hash = user.password;
//     if (password) hash = await bcrypt.hash(password, 10);
//     await db.query(
//       'UPDATE users SET name=?,email=?,no_wa=?,password=?,role=?,status=?,updated_at=NOW() WHERE id=?',
//       [name || user.name, email ?? user.email, no_wa ?? user.no_wa, hash, role || user.role, status || user.status, id]
//     );
//     res.json({ message: 'User updated' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };

// usersController.js – tambah validasi role di fungsi update

exports.update = async (req, res) => {
  try {
    const { name, email, no_wa, password, role, status } = req.body;
    const { id } = req.params;

    // Validasi role
    const VALID_ROLES = ['user', '4g3s', 'executor', 'admin'];
    if (role && !VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Role tidak valid' });
    }

    const [rows] = await db.query('SELECT * FROM users WHERE id=?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found' });

    const user = rows[0];
    let hash = user.password;
    if (password) hash = await bcrypt.hash(password, 10);

    await db.query(
      'UPDATE users SET name=?,email=?,no_wa=?,password=?,role=?,status=?,updated_at=NOW() WHERE id=?',
      [
        name || user.name,
        email ?? user.email,
        no_wa ?? user.no_wa,
        hash,
        role || user.role,
        status || user.status,
        id
      ]
    );
    res.json({ message: 'User updated' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    if (+req.params.id === req.user.id) return res.status(400).json({ message: 'Cannot delete yourself' });
    await db.query('DELETE FROM users WHERE id=?', [req.params.id]);
    res.json({ message: 'User deleted' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};
