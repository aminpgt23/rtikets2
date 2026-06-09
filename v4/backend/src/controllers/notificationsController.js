const db = require('../config/db');

exports.list = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const uid    = req.user.id;
    const offset = (page - 1) * limit;
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [uid, +limit, +offset]
    );
    const [[{ total }]] = await db.query('SELECT COUNT(*) total FROM notifications WHERE user_id=?', [uid]);
    const [[{ unread }]] = await db.query('SELECT COUNT(*) unread FROM notifications WHERE user_id=? AND is_read=0', [uid]);
    res.json({ rows, total: +total, unread: +unread });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.markRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === 'all') {
      await db.query('UPDATE notifications SET is_read=1 WHERE user_id=?', [req.user.id]);
    } else {
      await db.query('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?', [id, req.user.id]);
    }
    res.json({ message: 'Marked as read' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.unreadCount = async (req, res) => {
  try {
    const [[{ count }]] = await db.query(
      'SELECT COUNT(*) count FROM notifications WHERE user_id=? AND is_read=0', [req.user.id]
    );
    res.json({ count: +count });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};
