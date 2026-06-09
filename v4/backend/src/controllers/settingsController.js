const db = require('../config/db');

const ALLOWED_KEYS = [
  'app_name', 'app_description',
  'sla_high', 'sla_medium', 'sla_low',
  'allow_register', 'maintenance_mode',
  'notif_email',
  'sqmpest_variants',
  'category_variants',   // NEW: ticket categories from settings
  'running_text',        // NEW: marquee text shown on dashboard
];

exports.get = async (_req, res) => {
  try {
    const [rows] = await db.query('SELECT `key`,value FROM settings');
    const s = {};
    rows.forEach(r => (s[r.key] = r.value));
    // Defaults
    if (!s.category_variants) s.category_variants = 'Network/Internet,Hardware,Software,Email/Account,Printer,CCTV/Access,Server/Database,Phone/VoIP,Other';
    res.json(s);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.update = async (req, res) => {
  try {
    for (const key of ALLOWED_KEYS) {
      if (req.body[key] !== undefined) {
        const val = String(req.body[key]);
        await db.query(
          'INSERT INTO settings (`key`,value) VALUES (?,?) ON DUPLICATE KEY UPDATE value=?,updated_at=NOW()',
          [key, val, val]
        );
      }
    }
    const [rows] = await db.query('SELECT `key`,value FROM settings');
    const settings = {};
    rows.forEach(r => (settings[r.key] = r.value));
    res.json({ message: 'Settings saved', settings });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};
