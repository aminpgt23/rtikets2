const db = require('../config/db');
const { sendToUser } = require('./fcmController');

const TID = (id) => 'TKT-' + String(id).padStart(5, '0');

// Insert notification into database
const notify = async (userId, title, message, ticketId, type = 'info') => {
  try {
    await db.query(
      'INSERT INTO notifications (user_id, title, message, ticket_id, type) VALUES (?, ?, ?, ?, ?)',
      [userId, title, message, ticketId, type]
    );
  } catch (err) {
    console.error('Notify DB error:', err);
  }
};

// Notify all active admins (DB + push)
const notifyAdmins = async (title, message, ticketId, excludeIds = []) => {
  try {
    const [admins] = await db.query("SELECT id FROM users WHERE role='admin' AND status='active'");
    for (const admin of admins) {
      if (excludeIds.includes(admin.id)) continue;
      // Save to database
      await notify(admin.id, title, message, ticketId, 'admin');
      // Send push notification
      await sendToUser(admin.id, title, message, { ticket_id: ticketId });
    }
  } catch (err) {
    console.error('Notify admins error:', err);
  }
};

/* ======================== EXPORTED FUNCTIONS ======================== */

exports.list = async (req, res) => {
  try {
    const { q, status, priority, filter, sort = 'newest', page = 1, limit = 15, executor_id } = req.query;
    const { role, id: uid } = req.user;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];

    if (role === 'user') {
      where += ' AND t.created_by = ?';
      params.push(uid);
    } else if (role === 'executor') {
      where += ' AND t.executor_id = ?';
      params.push(uid);
    } else if (role === 'admin' && filter === 'my') {
      where += ' AND t.created_by = ?';
      params.push(uid);
    }

    if (role === 'admin' && executor_id) {
      where += ' AND t.executor_id = ?';
      params.push(executor_id);
    }

    if (q) {
      where += ' AND (t.title LIKE ? OR t.category LIKE ? OR u.name LIKE ?)';
      const l = `%${q}%`;
      params.push(l, l, l);
    }
    if (status) {
      where += ' AND t.status = ?';
      params.push(status);
    }
    if (priority) {
      where += ' AND t.priority = ?';
      params.push(priority);
    }

    const orders = {
      newest:   't.created_at DESC',
      oldest:   't.created_at ASC',
      priority: "FIELD(t.priority, 'high', 'medium', 'low')",
      updated:  't.updated_at DESC',
    };
    const ob = orders[sort] || 't.created_at DESC';

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) total FROM tickets t LEFT JOIN users u ON t.created_by = u.id ${where}`,
      params
    );
    const [rows] = await db.query(
      `SELECT t.*,
         u.name rname, u.nip rnip, u.email remail, u.no_wa rno_wa,
         e.name executor_name, e.id executor_id_ref, e.no_wa executor_no_wa
       FROM tickets t
       LEFT JOIN users u ON t.created_by = u.id
       LEFT JOIN users e ON t.executor_id = e.id
       ${where}
       ORDER BY ${ob}
       LIMIT ? OFFSET ?`,
      [...params, +limit, +offset]
    );
    res.json({ rows, total: +total, page: +page, pages: Math.ceil(total / limit) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, id: uid } = req.user;
    const [rows] = await db.query(
      `SELECT t.*,
         u.name rname, u.nip rnip, u.email remail, u.no_wa rno_wa,
         e.name executor_name, e.nip executor_nip, e.no_wa executor_wa
       FROM tickets t
       LEFT JOIN users u ON t.created_by = u.id
       LEFT JOIN users e ON t.executor_id = e.id
       WHERE t.id = ?`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Ticket not found' });
    const ticket = rows[0];

    if (role === 'user' && ticket.created_by !== uid)
      return res.status(403).json({ message: 'Access denied' });
    if (role === 'executor' && ticket.executor_id !== uid)
      return res.status(403).json({ message: 'Access denied' });

    const [logs] = await db.query(
      `SELECT l.*, u.name uname, u.role urole
       FROM ticket_logs l LEFT JOIN users u ON l.user_id = u.id
       WHERE l.ticket_id = ? ORDER BY l.created_at ASC`,
      [id]
    );
    res.json({ ...ticket, logs });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.create = async (req, res) => {
  const { ticket_date } = req.body;
  let customCreatedAt = null;
  if (ticket_date && /^\d{4}-\d{2}-\d{2}$/.test(ticket_date)) {
    // Append current time to the provided date
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    customCreatedAt = `${ticket_date} ${time}`;
  }
  try {
    const {
      title, description, category, priority,
      no_wa_user, lokasi, device,
      executor_id,
      job_status,
      status,
    } = req.body;

    if (!title || !description || !category)
      return res.status(400).json({ message: 'Title, description and category required' });

    const attachment = req.file ? req.file.filename : null;

    let finalExecutorId = null;
    if (executor_id) {
      const [rows] = await db.query(
        'SELECT id, role FROM users WHERE id = ? AND status = "active"',
        [executor_id]
      );
      if (!rows.length)
        return res.status(400).json({ message: 'Executor tidak ditemukan atau tidak aktif' });
      const executor = rows[0];
      if (!['executor', 'admin'].includes(executor.role))
        return res.status(400).json({ message: 'User bukan executor atau admin' });
      finalExecutorId = executor.id;
    }

    const isSelfAssign = finalExecutorId && req.user.id === +finalExecutorId;
    const finalStatus = status || (isSelfAssign ? 'close' : 'waiting');
    const finalJobStatus = job_status || (isSelfAssign ? 'complete' : 'pending');

    const [r] = await db.query(
      `INSERT INTO tickets
        (title, description, category, priority, status, job_status,
        attachment, no_wa_user, lokasi, device,
        created_by, executor_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, NOW()), NOW())`,
      [title, description, category, priority || 'medium',
      finalStatus, finalJobStatus,
      attachment,
      no_wa_user || null, lokasi || null, device || null,
      req.user.id, finalExecutorId,
      customCreatedAt]   // if null, COALESCE uses NOW()
    );
    
    const tid = r.insertId;
    const ticketIdStr = TID(tid);

    // Notify all active admins (DB + push)
    const adminMessage = `[${ticketIdStr}] dari ${req.user.name}${finalStatus === 'close' ? ' (auto-closed oleh executor)' : ''}`;
    const excludeIds = [req.user.id];
    if (finalExecutorId) excludeIds.push(+finalExecutorId);
    await notifyAdmins(`Ticket Baru: ${title}`, adminMessage, tid, excludeIds);

    // Notify executor if assigned
    if (finalExecutorId && +finalExecutorId !== req.user.id) {
      await notify(finalExecutorId, `Ticket Ditugaskan: ${title}`, `[${ticketIdStr}]`, tid, 'assign');
      await sendToUser(finalExecutorId, `Ticket Ditugaskan: ${title}`, `[${ticketIdStr}]`, { ticket_id: tid });
    }

    res.status(201).json({ message: 'Ticket created', id: tid, ticket_id: ticketIdStr });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, id: uid } = req.user;
    const [rows] = await db.query('SELECT * FROM tickets WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Ticket not found' });
    const ticket = rows[0];

    if (role === 'executor') {
      if (ticket.executor_id !== uid && ticket.created_by !== uid)
        return res.status(403).json({ message: 'Access denied' });
    }

    const { status, job_status, executor_id, sqmpest, estimate_time, notes } = req.body;

    if (role === 'executor') {
      await db.query(
        'UPDATE tickets SET job_status = ?, notes = ?, updated_at = NOW() WHERE id = ?',
        [job_status || ticket.job_status, notes ?? ticket.notes, id]
      );
      const logMsg = `[Executor Update] Job: ${job_status || ticket.job_status}`;
      await db.query(
        'INSERT INTO ticket_logs (ticket_id, user_id, message) VALUES (?, ?, ?)',
        [id, uid, logMsg]
      );
      await notify(ticket.created_by, 'Ticket Diperbarui Executor', `[${TID(id)}] Job: ${job_status}`, id, 'update');
      await sendToUser(ticket.created_by, 'Ticket Diperbarui Executor', `[${TID(id)}] Job: ${job_status}`, { ticket_id: id });
      return res.json({ message: 'Ticket updated' });
    }

    // Admin update
    if (status === 'accepted' && !executor_id && !ticket.executor_id)
      return res.status(400).json({ message: 'Executor wajib dipilih untuk menerima ticket' });

    await db.query(
      `UPDATE tickets SET
        status = COALESCE(?, status),
        job_status = COALESCE(?, job_status),
        executor_id = COALESCE(?, executor_id),
        sqmpest = COALESCE(?, sqmpest),
        estimate_time = COALESCE(?, estimate_time),
        notes = COALESCE(?, notes),
        updated_at = NOW()
       WHERE id = ?`,
      [status || null, job_status || null, executor_id || null,
       sqmpest ?? null, estimate_time ?? null, notes ?? null, id]
    );

    const logMsg = `[Admin Update] Status: ${status || ticket.status} | Job: ${job_status || ticket.job_status}` +
      (executor_id ? ` | Executor ID: ${executor_id}` : '');
    await db.query(
      'INSERT INTO ticket_logs (ticket_id, user_id, message) VALUES (?, ?, ?)',
      [id, uid, logMsg]
    );
    if (ticket.created_by !== uid) {
      await notify(ticket.created_by, 'Status Ticket Diperbarui', `[${TID(id)}] Status: ${status || ticket.status}`, id, 'update');
      await sendToUser(ticket.created_by, 'Status Ticket Diperbarui', `[${TID(id)}] Status: ${status || ticket.status}`, { ticket_id: id });
    }

    if (executor_id && +executor_id !== ticket.executor_id && +executor_id !== uid) {
      await notify(+executor_id, 'Ticket Ditugaskan ke Anda', `[${TID(id)}] ${ticket.title}`, id, 'assign');
      await sendToUser(+executor_id, 'Ticket Ditugaskan ke Anda', `[${TID(id)}] ${ticket.title}`, { ticket_id: id });
    }
    res.json({ message: 'Ticket updated' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    const { role, id: uid } = req.user;
    if (!message?.trim()) return res.status(400).json({ message: 'Comment kosong' });

    const [rows] = await db.query('SELECT * FROM tickets WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Ticket not found' });
    const ticket = rows[0];

    if (role === 'user' && ticket.created_by !== uid)
      return res.status(403).json({ message: 'Access denied' });
    if (role === 'executor' && ticket.executor_id !== uid)
      return res.status(403).json({ message: 'Access denied' });

    await db.query(
      'INSERT INTO ticket_logs (ticket_id, user_id, message) VALUES (?, ?, ?)',
      [id, uid, message]
    );

    if (role === 'user') {
      const [admins] = await db.query("SELECT id FROM users WHERE role = 'admin' AND status = 'active'");
      for (const a of admins) {
        if (a.id === uid || (ticket.executor_id && a.id === ticket.executor_id)) continue;
        await notify(a.id, 'User Membalas Ticket', `[${TID(id)}] ${req.user.name}`, id, 'reply');
        await sendToUser(a.id, 'User Membalas Ticket', `[${TID(id)}] ${req.user.name}`, { ticket_id: id });
      }
      if (ticket.executor_id && ticket.executor_id !== uid) {
        await notify(ticket.executor_id, 'User Membalas', `[${TID(id)}]`, id, 'reply');
        await sendToUser(ticket.executor_id, 'User Membalas', `[${TID(id)}]`, { ticket_id: id });
      }
    } else {
      if (ticket.created_by !== uid) {
        await notify(ticket.created_by, 'Balasan Baru pada Ticket Anda', `[${TID(id)}] Pesan baru`, id, 'reply');
        await sendToUser(ticket.created_by, 'Balasan Baru pada Ticket Anda', `[${TID(id)}] Pesan baru`, { ticket_id: id });
      }
    }
    res.status(201).json({ message: 'Comment added' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.query('DELETE FROM tickets WHERE id = ?', [req.params.id]);
    res.json({ message: 'Ticket deleted' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.stats = async (req, res) => {
  try {
    const { role, id: uid } = req.user;
    let where = '';
    let params = [];
    if (role === 'user') {
      where = 'WHERE created_by = ?';
      params = [uid];
    } else if (role === 'executor') {
      where = 'WHERE executor_id = ?';
      params = [uid];
    }
    const and = where ? ' AND ' : ' WHERE ';

    const [[total]] = await db.query(`SELECT COUNT(*) c FROM tickets ${where}`, params);
    const [[waiting]] = await db.query(`SELECT COUNT(*) c FROM tickets ${where}${and}status = 'waiting'`, params);
    const [[accepted]] = await db.query(`SELECT COUNT(*) c FROM tickets ${where}${and}status = 'accepted'`, params);
    const [[closed]] = await db.query(`SELECT COUNT(*) c FROM tickets ${where}${and}status = 'close'`, params);
    const [[progress]] = await db.query(`SELECT COUNT(*) c FROM tickets ${where}${and}job_status = 'on_progress'`, params);
    const [[complete]] = await db.query(`SELECT COUNT(*) c FROM tickets ${where}${and}job_status = 'complete'`, params);
    const [[high]] = await db.query(`SELECT COUNT(*) c FROM tickets ${where}${and}priority = 'high'`, params);
    const [trend] = await db.query(
      `SELECT DATE(created_at) d, COUNT(*) c FROM tickets WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) GROUP BY DATE(created_at) ORDER BY d`
    );
    res.json({
      total: total.c,
      waiting: waiting.c,
      accepted: accepted.c,
      close: closed.c,
      on_progress: progress.c,
      complete: complete.c,
      high: high.c,
      trend,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.dashboardSummary = async (_req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const firstDayThisMonth = today.slice(0, 7) + '-01';
    const d = new Date(); d.setMonth(d.getMonth() - 1);
    const firstDayPrevMonth = d.toISOString().slice(0, 7) + '-01';
    const lastDayPrevMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10);

    const [[todayRow]] = await db.query(
      `SELECT COUNT(*) total, SUM(status = 'close') closed, SUM(status = 'waiting') waiting, SUM(status = 'accepted') accepted
       FROM tickets WHERE DATE(created_at) = ?`,
      [today]
    );
    const [[thisMonth]] = await db.query(
      `SELECT COUNT(*) total, SUM(status = 'close') closed FROM tickets WHERE created_at >= ?`,
      [firstDayThisMonth]
    );
    const [[prevMonth]] = await db.query(
      `SELECT COUNT(*) total, SUM(status = 'close') closed FROM tickets WHERE created_at BETWEEN ? AND ?`,
      [firstDayPrevMonth, lastDayPrevMonth + ' 23:59:59']
    );
    const [[allTime]] = await db.query(`SELECT COUNT(*) total, SUM(status = 'close') closed FROM tickets`);
    const [byExecutor] = await db.query(
      `SELECT u.id, u.name executor_name,
         COUNT(t.id) total,
         SUM(t.status = 'close') closed,
         SUM(t.status <> 'close') open_count,
         SUM(DATE(t.created_at) = CURDATE()) today_count
       FROM users u
       LEFT JOIN tickets t ON t.executor_id = u.id
       WHERE u.role IN ('executor', 'admin') AND u.status = 'active'
       GROUP BY u.id, u.name
       ORDER BY total DESC`
    );
    res.json({
      today: todayRow,
      this_month: thisMonth,
      prev_month: prevMonth,
      all_time: allTime,
      by_executor: byExecutor,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.reports = async (_req, res) => {
  try {
    const [[stats]] = await db.query(
      `SELECT COUNT(*) total,
         SUM(status = 'waiting') waiting,
         SUM(status = 'accepted') accepted,
         SUM(status = 'close') closed,
         ROUND(AVG(CASE WHEN status = 'close' THEN TIMESTAMPDIFF(HOUR, created_at, updated_at) END), 1) avg_close_hours
       FROM tickets`
    );
    const [by_cat] = await db.query(
      'SELECT category, COUNT(*) c FROM tickets GROUP BY category ORDER BY c DESC LIMIT 10'
    );
    const [by_pri] = await db.query('SELECT priority, COUNT(*) c FROM tickets GROUP BY priority');
    const [monthly] = await db.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') ym, COUNT(*) c
       FROM tickets WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
       GROUP BY ym ORDER BY ym`
    );
    const [top_exec] = await db.query(
      `SELECT u.name executor, COUNT(*) c
       FROM tickets t JOIN users u ON t.executor_id = u.id
       GROUP BY t.executor_id ORDER BY c DESC LIMIT 5`
    );
    res.json({ stats, by_cat, by_pri, monthly, top_exec });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.executorStats = async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name executor_name,
         COUNT(t.id) total,
         SUM(t.status = 'close') closed,
         SUM(t.status <> 'close') open,
         ROUND(SUM(t.status = 'close') / NULLIF(COUNT(t.id), 0) * 100, 1) close_pct
       FROM users u
       LEFT JOIN tickets t ON t.executor_id = u.id
       WHERE u.role IN ('executor', 'admin') AND u.status = 'active'
       GROUP BY u.id, u.name
       ORDER BY total DESC`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.export = async (req, res) => {
  try {
    const { from, to } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (from) {
      where += ' AND DATE(t.created_at) >= ?';
      params.push(from);
    }
    if (to) {
      where += ' AND DATE(t.created_at) <= ?';
      params.push(to);
    }
    const [rows] = await db.query(
      `SELECT t.id, t.title, t.category, t.priority, t.status, t.job_status,
         u.name requester, u.nip requester_nip, u.no_wa requester_wa,
         e.name executor, t.sqmpest, t.estimate_time,
         t.no_wa_user, t.lokasi, t.device, t.notes,
         t.created_at, t.updated_at
       FROM tickets t
       LEFT JOIN users u ON t.created_by = u.id
       LEFT JOIN users e ON t.executor_id = e.id
       ${where}
       ORDER BY t.created_at DESC`,
      params
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};