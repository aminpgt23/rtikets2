// const db      = require('../config/db');
// const bcrypt  = require('bcryptjs');
// const jwt     = require('jsonwebtoken');


// const signToken = (user) =>
//   jwt.sign(
//     { 
//       id: user.id, 
//       nip: user.nip, 
//       name: user.name, 
//       role: user.role, 
//       email: user.email, 
//       no_wa: user.no_wa,
//       workspace_id: user.workspace_id   // tambahan penting
//     },
//     process.env.JWT_SECRET,
//     { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
//   );

// exports.login = async (req, res) => {
//   try {
//     const { nip, password } = req.body;
//     if (!nip || !password) return res.status(400).json({ message: 'NIP and password are required' });

//     const [rows] = await db.query('SELECT * FROM users WHERE nip = ? AND status = "active"', [nip]);
//     if (!rows.length) return res.status(401).json({ message: 'Invalid NIP or password' });

//     const user = rows[0];
//     const match = await bcrypt.compare(password, user.password);
//     if (!match) return res.status(401).json({ message: 'Invalid NIP or password' });

//     const token = signToken(user);
//     const { password: _pw, ...safeUser } = user;
//     res.json({ token, user: safeUser });
//   } catch (e) {
//     console.error(e);
//     res.status(500).json({ message: 'Server error' });
//   }
// };

// exports.me = async (req, res) => {
//   try {
//     const [rows] = await db.query('SELECT id,nip,name,email,no_wa,role,status,created_at FROM users WHERE id = ?', [req.user.id]);
//     if (!rows.length) return res.status(404).json({ message: 'User not found' });
//     res.json(rows[0]);
//   } catch (e) {
//     console.error(e);
//     res.status(500).json({ message: 'Server error' });
//   }
// };

// exports.updateProfile = async (req, res) => {
//   try {
//     const { name, email, no_wa, current_password, new_password } = req.body;
//     const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
//     if (!rows.length) return res.status(404).json({ message: 'User not found' });
//     const user = rows[0];

//     let passwordHash = user.password;
//     if (new_password) {
//       if (!current_password) return res.status(400).json({ message: 'Current password required' });
//       const ok = await bcrypt.compare(current_password, user.password);
//       if (!ok) return res.status(400).json({ message: 'Current password incorrect' });
//       passwordHash = await bcrypt.hash(new_password, 10);
//     }

//     await db.query('UPDATE users SET name=?,email=?,no_wa=?,password=?,updated_at=NOW() WHERE id=?',
//       [name || user.name, email ?? user.email, no_wa ?? user.no_wa, passwordHash, req.user.id]);

//     const [updated] = await db.query('SELECT id,nip,name,email,no_wa,role,status FROM users WHERE id=?', [req.user.id]);
//     res.json({ message: 'Profile updated', user: updated[0] });
//   } catch (e) {
//     console.error(e);
//     res.status(500).json({ message: 'Server error' });
//   }
// };


const db     = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');

/* ──────────────────────────────────────────────────────────
   CONFIG
────────────────────────────────────────────────────────── */
const ADMIN_WA     = process.env.ADMIN_WA     || '6281398847647';   // nomor admin untuk reset PW
const ADMIN_NAME   = process.env.ADMIN_NAME   || 'Admin Rticket';
const BOT_NUMBER   = process.env.BOT_NUMBER   || '6285135411695';
const MAX_BIO_FAIL = 3;   // maksimal gagal biometrik/pola sebelum fallback ke NIP+password

const signToken = (user) =>
  jwt.sign(
    { id: user.id, nip: user.nip, name: user.name,
      role: user.role, email: user.email, no_wa: user.no_wa,
      workspace_id: user.workspace_id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

/* ──────────────────────────────────────────────────────────
   LOGIN DENGAN NIP + PASSWORD
────────────────────────────────────────────────────────── */
exports.login = async (req, res) => {
  try {
    const { nip, password } = req.body;
    if (!nip || !password)
      return res.status(400).json({ message: 'NIP dan password wajib diisi' });

    const [rows] = await db.query(
      'SELECT * FROM users WHERE nip = ? AND status = "active"', [nip]
    );
    if (!rows.length)
      return res.status(401).json({ message: 'NIP atau password salah' });

    const user = rows[0];

    // Support password PHP ($2y$) maupun JS ($2b$)
    const hash = user.password.replace(/^\$2y\$/, '$2b$');
    const match = await bcrypt.compare(password, hash);
    if (!match)
      return res.status(401).json({ message: 'NIP atau password salah' });

    // Reset hitungan gagal biometrik karena berhasil login manual
    await db.query(
      'UPDATE users SET bio_fail_count = 0 WHERE id = ?', [user.id]
    ).catch(() => {});

    const token = signToken(user);
    const { password: _pw, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) {
    console.error('[login]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   GET PROFILE
────────────────────────────────────────────────────────── */
exports.me = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, nip, name, email, no_wa, role, status, created_at,
              has_biometric, has_pattern
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'User not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error('[me]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   UPDATE PROFILE  (termasuk ganti password)
────────────────────────────────────────────────────────── */
exports.updateProfile = async (req, res) => {
  try {
    const { name, email, no_wa, current_password, new_password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found' });

    const user = rows[0];
    let passwordHash = user.password;

    if (new_password) {
      if (!current_password)
        return res.status(400).json({ message: 'Current password required' });
      const hash  = user.password.replace(/^\$2y\$/, '$2b$');
      const ok    = await bcrypt.compare(current_password, hash);
      if (!ok) return res.status(400).json({ message: 'Current password incorrect' });
      passwordHash = await bcrypt.hash(new_password, 10);
    }

    await db.query(
      'UPDATE users SET name=?,email=?,no_wa=?,password=?,updated_at=NOW() WHERE id=?',
      [name || user.name, email ?? user.email, no_wa ?? user.no_wa, passwordHash, req.user.id]
    );

    const [updated] = await db.query(
      'SELECT id,nip,name,email,no_wa,role,status FROM users WHERE id=?', [req.user.id]
    );
    res.json({ message: 'Profile updated', user: updated[0] });
  } catch (e) {
    console.error('[updateProfile]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   BIOMETRIC  ─  REGISTER
   Simpan credential_id (public key credential id dari WebAuthn / device fingerprint)
   Frontend mengirim:  { credential_id: string, public_key: string }
────────────────────────────────────────────────────────── */
exports.registerBiometric = async (req, res) => {
  try {
    const { credential_id, public_key } = req.body;
    if (!credential_id)
      return res.status(400).json({ message: 'credential_id wajib diisi' });

    await db.query(
      `INSERT INTO user_biometrics (user_id, type, credential_id, public_key, created_at)
       VALUES (?, 'fingerprint', ?, ?, NOW())
       ON DUPLICATE KEY UPDATE public_key=VALUES(public_key), updated_at=NOW()`,
      [req.user.id, credential_id, public_key || null]
    );
    await db.query('UPDATE users SET has_biometric=1 WHERE id=?', [req.user.id]);

    res.json({ message: 'Biometrik berhasil didaftarkan' });
  } catch (e) {
    console.error('[registerBiometric]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   BIOMETRIC  ─  LOGIN
   Frontend mengirim: { credential_id: string, nip: string }
   Backend: validasi credential_id dimiliki user ber-nip tersebut
────────────────────────────────────────────────────────── */
exports.loginBiometric = async (req, res) => {
  try {
    const { credential_id, nip } = req.body;
    if (!credential_id || !nip)
      return res.status(400).json({ message: 'credential_id dan nip wajib diisi' });

    // 1. Ambil user
    const [userRows] = await db.query(
      'SELECT * FROM users WHERE nip = ? AND status = "active"', [nip]
    );
    if (!userRows.length)
      return res.status(401).json({ message: 'User tidak ditemukan' });
    const user = userRows[0];

    // 2. Cek apakah sudah melebihi batas gagal → wajib login manual
    const failCount = user.bio_fail_count || 0;
    if (failCount >= MAX_BIO_FAIL) {
      return res.status(403).json({
        message: 'Terlalu banyak percobaan gagal. Silakan login dengan NIP & password.',
        force_password: true,
      });
    }

    // 3. Cari credential
    const [bioRows] = await db.query(
      `SELECT id FROM user_biometrics
       WHERE user_id = ? AND credential_id = ? AND type = 'fingerprint'`,
      [user.id, credential_id]
    );

    if (!bioRows.length) {
      // Gagal → tambah hitungan
      await db.query(
        'UPDATE users SET bio_fail_count = bio_fail_count + 1 WHERE id = ?', [user.id]
      );
      const remaining = MAX_BIO_FAIL - failCount - 1;
      return res.status(401).json({
        message: `Autentikasi biometrik gagal. Sisa percobaan: ${remaining}`,
        remaining,
      });
    }

    // 4. Sukses → reset fail count
    await db.query('UPDATE users SET bio_fail_count = 0 WHERE id = ?', [user.id]);

    const token = signToken(user);
    const { password: _pw, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) {
    console.error('[loginBiometric]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   PATTERN  ─  REGISTER
   Frontend mengirim: { pattern_hash: string }  (hash dari pola)
────────────────────────────────────────────────────────── */
exports.registerPattern = async (req, res) => {
  try {
    const { pattern_hash } = req.body;
    if (!pattern_hash || pattern_hash.length < 4)
          return res.status(400).json({ message: 'Pattern tidak valid (minimal 4 titik)' });
      // return res.status(400).json({ message: 'Pattern tidak valid' });

    const hashed = await bcrypt.hash(pattern_hash, 10);
    await db.query(
      `INSERT INTO user_biometrics (user_id, type, credential_id, public_key, created_at)
       VALUES (?, 'pattern', ?, ?, NOW())
       ON DUPLICATE KEY UPDATE public_key=VALUES(public_key), updated_at=NOW()`,
      [req.user.id, 'pattern_' + req.user.id, hashed]
    );
    await db.query('UPDATE users SET has_pattern=1 WHERE id=?', [req.user.id]);

    res.json({ message: 'Pola berhasil didaftarkan' });
  } catch (e) {
    console.error('[registerPattern]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   PATTERN  ─  LOGIN
   Frontend mengirim: { pattern_hash: string, nip: string }
────────────────────────────────────────────────────────── */
exports.loginPattern = async (req, res) => {
  try {
    const { pattern_hash, nip } = req.body;
    if (!pattern_hash || !nip)
      return res.status(400).json({ message: 'pattern_hash dan nip wajib diisi' });

    const [userRows] = await db.query(
      'SELECT * FROM users WHERE nip = ? AND status = "active"', [nip]
    );
    if (!userRows.length)
      return res.status(401).json({ message: 'User tidak ditemukan' });
    const user = userRows[0];

    const failCount = user.bio_fail_count || 0;
    if (failCount >= MAX_BIO_FAIL) {
      return res.status(403).json({
        message: 'Terlalu banyak percobaan gagal. Silakan login dengan NIP & password.',
        force_password: true,
      });
    }

    const [bioRows] = await db.query(
      `SELECT id, public_key FROM user_biometrics
       WHERE user_id = ? AND type = 'pattern'`,
      [user.id]
    );

    if (!bioRows.length || !bioRows[0].public_key) {
      return res.status(404).json({ message: 'Pola belum terdaftar' });
    }

    const match = await bcrypt.compare(pattern_hash, bioRows[0].public_key);
    if (!match) {
      await db.query('UPDATE users SET bio_fail_count = bio_fail_count + 1 WHERE id = ?', [user.id]);
      const remaining = MAX_BIO_FAIL - failCount - 1;
      return res.status(401).json({
        message: `Pola salah. Sisa percobaan: ${remaining}`,
        remaining,
      });
    }

    await db.query('UPDATE users SET bio_fail_count = 0 WHERE id = ?', [user.id]);
    const token = signToken(user);
    const { password: _pw, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) {
    console.error('[loginPattern]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   HAPUS BIOMETRIK / POLA
────────────────────────────────────────────────────────── */
exports.removeBiometric = async (req, res) => {
  try {
    const { type } = req.body; // 'fingerprint' | 'pattern' | 'all'
    if (!['fingerprint','pattern','all'].includes(type))
      return res.status(400).json({ message: 'type tidak valid' });

    if (type === 'all') {
      await db.query('DELETE FROM user_biometrics WHERE user_id=?', [req.user.id]);
      await db.query('UPDATE users SET has_biometric=0, has_pattern=0 WHERE id=?', [req.user.id]);
    } else {
      await db.query(
        'DELETE FROM user_biometrics WHERE user_id=? AND type=?', [req.user.id, type]
      );
      const col = type === 'fingerprint' ? 'has_biometric' : 'has_pattern';
      await db.query(`UPDATE users SET ${col}=0 WHERE id=?`, [req.user.id]);
    }
    res.json({ message: `${type} dihapus` });
  } catch (e) {
    console.error('[removeBiometric]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   CEK STATUS BIOMETRIK  (frontend pakai untuk tahu apakah
   user punya fingerprint/pola terdaftar)
────────────────────────────────────────────────────────── */
exports.bioStatus = async (req, res) => {
  try {
    const { nip } = req.query;
    if (!nip) return res.status(400).json({ message: 'nip wajib diisi' });

    const [rows] = await db.query(
      `SELECT has_biometric, has_pattern, bio_fail_count,
              CASE WHEN bio_fail_count >= ${MAX_BIO_FAIL} THEN 1 ELSE 0 END AS force_password
       FROM users WHERE nip = ? AND status = 'active'`,
      [nip]
    );
    if (!rows.length) return res.status(404).json({ message: 'User tidak ditemukan' });
    res.json(rows[0]);
  } catch (e) {
    console.error('[bioStatus]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   RESET PASSWORD  ─ REQUEST (kirim token via WA / nomor admin)
   POST /auth/reset-request   body: { nip }
   → menghasilkan link WA ke admin dengan token reset
────────────────────────────────────────────────────────── */
exports.resetPasswordRequest = async (req, res) => {
  try {
    const { nip } = req.body;
    if (!nip) return res.status(400).json({ message: 'NIP wajib diisi' });

    const [rows] = await db.query(
      'SELECT id, name, no_wa FROM users WHERE nip = ? AND status = "active"', [nip]
    );
    if (!rows.length)
      return res.status(404).json({ message: 'NIP tidak ditemukan' });

    const user       = rows[0];
    const token      = crypto.randomBytes(24).toString('hex');
    const expiredAt  = new Date(Date.now() + 3 * 60 * 60 * 1000); // 3 jam

    await db.query(
      `INSERT INTO password_reset_tokens (user_id, token, expires_at)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE token=VALUES(token), expires_at=VALUES(expires_at)`,
      [user.id, token, expiredAt]
    );

    const resetLink    = `${process.env.CLIENT_URL || 'https://amynt.my.id'}/reset-password?token=${token}`;
    const adminMessage = encodeURIComponent(
      `Halo ${ADMIN_NAME},\n` +
      `Pengguna *${user.name}* (NIP: ${nip}) meminta reset password.\n\n` +
      `Link reset:\n${resetLink}\n\n` +
      `Token berlaku 3 jam.`
    );
    const adminWaLink = `https://wa.me/${ADMIN_WA}?text=${adminMessage}`;

    res.json({
      message: 'Permintaan reset dikirim',
      wa_link: adminWaLink,   // Frontend tampilkan tombol "Hubungi Admin via WA"
    });
  } catch (e) {
    console.error('[resetPasswordRequest]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   RESET PASSWORD  ─ CONFIRM
   POST /auth/reset-confirm   body: { token, new_password }
────────────────────────────────────────────────────────── */
exports.resetPasswordConfirm = async (req, res) => {
  try {
    const { token, new_password } = req.body;
    if (!token || !new_password)
      return res.status(400).json({ message: 'Token dan password baru wajib diisi' });
    if (new_password.length < 6)
      return res.status(400).json({ message: 'Password minimal 6 karakter' });

    const [rows] = await db.query(
      `SELECT prt.user_id, prt.expires_at
       FROM password_reset_tokens prt
       WHERE prt.token = ?`,
      [token]
    );
    if (!rows.length)
      return res.status(400).json({ message: 'Token tidak valid' });
    if (new Date(rows[0].expires_at) < new Date())
      return res.status(400).json({ message: 'Token sudah kadaluarsa' });

    const hash = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE users SET password=?, updated_at=NOW() WHERE id=?', [hash, rows[0].user_id]);
    await db.query('DELETE FROM password_reset_tokens WHERE user_id=?', [rows[0].user_id]);

    // Reset bio fail count juga
    await db.query('UPDATE users SET bio_fail_count=0 WHERE id=?', [rows[0].user_id]);

    res.json({ message: 'Password berhasil direset. Silakan login.' });
  } catch (e) {
    console.error('[resetPasswordConfirm]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   PROFILE AUDIT (Aktivitas user)
────────────────────────────────────────────────────────── */
exports.profileAudit = async (req, res) => {
  try {
    const userId = req.user.id;
    // Combine logs from different tables
    const [ticketLogs] = await db.query(
      `SELECT 'ticket' as source, id, message as detail, created_at FROM ticket_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 20`, [userId]
    );
    const [maintLogs] = await db.query(
      `SELECT 'maintenance' as source, id, message as detail, created_at FROM maintenance_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 20`, [userId]
    );
    const [projLogs] = await db.query(
      `SELECT 'project' as source, id, CONCAT(action, ' ', IFNULL(detail, '')) as detail, created_at FROM project_activity WHERE user_id=? ORDER BY created_at DESC LIMIT 20`, [userId]
    );
    
    const allLogs = [...ticketLogs, ...maintLogs, ...projLogs]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 50);
      
    res.json(allLogs);
  } catch (e) {
    console.error('[profileAudit]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ──────────────────────────────────────────────────────────
   PROFILE BEHAVIOR (Statistik user)
────────────────────────────────────────────────────────── */
exports.profileBehavior = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Tickets stats
    const [[{ ticketsCreated }]] = await db.query(`SELECT COUNT(*) as ticketsCreated FROM tickets WHERE created_by=?`, [userId]);
    const [[{ ticketsSolved }]] = await db.query(`SELECT COUNT(*) as ticketsSolved FROM tickets WHERE executor_id=? AND status='close'`, [userId]);
    
    // Maintenance stats
    const [[{ maintDone }]] = await db.query(`SELECT COUNT(*) as maintDone FROM maintenance_records WHERE created_by=? AND status='done'`, [userId]);
    
    // Project tasks stats
    const [[{ tasksCompleted }]] = await db.query(`SELECT COUNT(*) as tasksCompleted FROM project_tasks WHERE assignee_id=? AND task_condition='completed'`, [userId]);
    
    res.json({
      ticketsCreated,
      ticketsSolved,
      maintDone,
      tasksCompleted
    });
  } catch (e) {
    console.error('[profileBehavior]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

