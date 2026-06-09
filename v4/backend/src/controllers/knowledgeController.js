const db = require('../config/db');

exports.list = async (req, res) => {
  try {
    const { q, category } = req.query;
    let where = 'WHERE 1=1'; const params = [];
    if (q) { where += ' AND (title LIKE ? OR content LIKE ? OR tags LIKE ?)'; const l = `%${q}%`; params.push(l, l, l); }
    if (category) { where += ' AND category=?'; params.push(category); }
    const [rows] = await db.query(
      `SELECT k.*, u.name author_name FROM kb_articles k LEFT JOIN users u ON k.author_id=u.id ${where} ORDER BY k.created_at DESC`,
      params
    );
    res.json(rows);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.getById = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT k.*, u.name author_name FROM kb_articles k LEFT JOIN users u ON k.author_id=u.id WHERE k.id=?', [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Article not found' });
    res.json(rows[0]);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.create = async (req, res) => {
  try {
    const { title, content, category, tags } = req.body;
    if (!title || !content) return res.status(400).json({ message: 'Title and content required' });
    const [r] = await db.query(
      'INSERT INTO kb_articles (title,content,category,tags,author_id) VALUES (?,?,?,?,?)',
      [title, content, category || 'General', tags || '', req.user.id]
    );
    res.status(201).json({ message: 'Article created', id: r.insertId });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.update = async (req, res) => {
  try {
    const { title, content, category, tags } = req.body;
    await db.query(
      'UPDATE kb_articles SET title=?,content=?,category=?,tags=?,updated_at=NOW() WHERE id=?',
      [title, content, category, tags, req.params.id]
    );
    res.json({ message: 'Article updated' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};

exports.remove = async (req, res) => {
  try {
    await db.query('DELETE FROM kb_articles WHERE id=?', [req.params.id]);
    res.json({ message: 'Article deleted' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};
