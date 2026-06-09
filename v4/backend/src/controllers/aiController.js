const db    = require('../config/db');
const https = require('https');

// ─── Groq API helper (OpenAI-compatible, no extra packages needed) ─
function groqChat(messages, systemPrompt) {
  return new Promise((resolve, reject) => {
    const key = process.env.GROQ_API_KEY;
    if (!key) return reject(new Error('GROQ_API_KEY tidak dikonfigurasi di .env'));

    const body = JSON.stringify({
      model      : 'llama-3.3-70b-versatile',
      messages   : [{ role: 'system', content: systemPrompt }, ...messages],
      temperature: 0.5,
      max_tokens : 2500,
    });

    const options = {
      hostname: 'api.groq.com',
      path    : '/openai/v1/chat/completions',
      method  : 'POST',
      headers : {
        'Content-Type'  : 'application/json',
        'Authorization' : `Bearer ${key}`,
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(raw);
          if (res.statusCode !== 200) {
            reject(new Error(parsed.error?.message || `Groq HTTP ${res.statusCode}`));
          } else {
            resolve(parsed);
          }
        } catch { reject(new Error('Respons Groq tidak valid (bukan JSON)')); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * GET /api/ai/context
 * Returns role-filtered context for the AI assistant.
 */
exports.getContext = async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = user.role === 'admin';
    const isExecutor = user.role === 'executor' || user.role === '4g3s';

    /* ── TICKETS ──────────────────────────────────────────── */
    let ticketQuery, ticketParams;
    if (isAdmin) {
      ticketQuery = `
        SELECT t.id, t.request_id, t.title, t.description, t.category, t.priority,
               t.status, t.job_status, t.lokasi, t.device, t.created_at,
               u.name AS requester_name, e.name AS executor_name
        FROM tickets t
        LEFT JOIN users u ON t.created_by = u.id
        LEFT JOIN users e ON t.executor_id = e.id
        ORDER BY t.created_at DESC LIMIT 50`;
      ticketParams = [];
    } else if (isExecutor) {
      ticketQuery = `
        SELECT t.id, t.request_id, t.title, t.description, t.category, t.priority,
               t.status, t.job_status, t.lokasi, t.device, t.created_at,
               u.name AS requester_name
        FROM tickets t LEFT JOIN users u ON t.created_by = u.id
        WHERE t.executor_id = ? OR t.created_by = ?
        ORDER BY t.created_at DESC LIMIT 50`;
      ticketParams = [user.id, user.id];
    } else {
      ticketQuery = `
        SELECT id, request_id, title, description, category, priority,
               status, job_status, lokasi, device, created_at
        FROM tickets
        WHERE created_by = ?
        ORDER BY created_at DESC LIMIT 50`;
      ticketParams = [user.id];
    }

    /* ── DAILY JOBS ───────────────────────────────────────── */
    let djQuery, djParams;
    if (isAdmin) {
      djQuery = `
        SELECT dj.id, dj.title, dj.description, dj.category, dj.status, dj.priority,
               dj.shift, dj.job_date, dj.location, u.name AS user_name
        FROM daily_jobs dj LEFT JOIN users u ON dj.user_id = u.id
        ORDER BY dj.job_date DESC LIMIT 50`;
      djParams = [];
    } else {
      djQuery = `
        SELECT id, title, description, category, status, priority,
               shift, job_date, location
        FROM daily_jobs
        WHERE user_id = ?
        ORDER BY job_date DESC LIMIT 50`;
      djParams = [user.id];
    }

    /* ── MAINTENANCE RECORDS (enriched with machine + schedule) ── */
    let maintQuery, maintParams;
    if (isAdmin || isExecutor) {
      maintQuery = `
        SELECT m.id, m.title, m.description, m.type, m.status, m.priority,
               m.shift, m.work_date, m.started_at, m.completed_at, m.notes, m.created_at,
               mc.name AS machine_name, mc.machine_code, mc.location AS machine_location,
               ms.scheduled_at, ms.start_date AS sched_start, ms.end_date AS sched_end,
               ms.status AS schedule_status,
               u.name AS user_name
        FROM maintenance_records m
        LEFT JOIN machines mc ON m.machine_id = mc.id
        LEFT JOIN machine_schedules ms ON m.schedule_id = ms.id
        LEFT JOIN users u ON m.created_by = u.id
        ORDER BY m.created_at DESC LIMIT 40`;
      maintParams = [];
    } else {
      maintQuery = `
        SELECT m.id, m.title, m.description, m.type, m.status, m.priority,
               m.shift, m.work_date, m.started_at, m.completed_at, m.created_at,
               mc.name AS machine_name, mc.machine_code
        FROM maintenance_records m
        LEFT JOIN machines mc ON m.machine_id = mc.id
        WHERE m.created_by = ?
        ORDER BY m.created_at DESC LIMIT 30`;
      maintParams = [user.id];
    }

    /* ── MACHINE SCHEDULES (SLA / jadwal maintenance) ──────── */
    let schedQuery, schedParams;
    if (isAdmin || isExecutor) {
      schedQuery = `
        SELECT ms.id, ms.scheduled_at, ms.start_date, ms.end_date, ms.status, ms.notes,
               ms.actual_started_at, ms.actual_completed_at,
               mc.name AS machine_name, mc.machine_code, mc.location AS machine_location,
               u.name AS pic_name,
               CASE
                 WHEN ms.status IN ('scheduled','in_progress') AND ms.end_date < CURDATE()
                   THEN DATEDIFF(CURDATE(), ms.end_date)
                 ELSE 0
               END AS overdue_days,
               CASE
                 WHEN ms.status IN ('scheduled','in_progress') AND ms.scheduled_at < NOW()
                   THEN TIMESTAMPDIFF(HOUR, ms.scheduled_at, NOW())
                 ELSE 0
               END AS overdue_hours
        FROM machine_schedules ms
        LEFT JOIN machines mc ON ms.machine_id = mc.id
        LEFT JOIN users u ON ms.pic_user_id = u.id
        ORDER BY ms.scheduled_at DESC LIMIT 50`;
      schedParams = [];
    } else {
      schedQuery = `
        SELECT ms.id, ms.scheduled_at, ms.start_date, ms.end_date, ms.status, ms.notes,
               mc.name AS machine_name, mc.machine_code,
               CASE
                 WHEN ms.status IN ('scheduled','in_progress') AND ms.end_date < CURDATE()
                   THEN DATEDIFF(CURDATE(), ms.end_date)
                 ELSE 0
               END AS overdue_days
        FROM machine_schedules ms
        LEFT JOIN machines mc ON ms.machine_id = mc.id
        WHERE ms.pic_user_id = ? OR ms.created_by = ?
        ORDER BY ms.scheduled_at DESC LIMIT 30`;
      schedParams = [user.id, user.id];
    }

    /* ── PROJECTS ─────────────────────────────────────────
       Include projects where user is owner OR member.
       Admin fetches ALL projects.
    ─────────────────────────────────────────────────────── */
    let projectQuery, projectParams;
    if (isAdmin) {
      projectQuery = `
        SELECT p.id, p.name, p.description, p.status, p.priority, p.start_date, p.due_date,
               u.name AS owner_name,
               (SELECT COUNT(*) FROM project_tasks pt WHERE pt.project_id = p.id AND pt.is_archived = 0) AS total_tasks,
               (SELECT COUNT(*) FROM project_tasks pt WHERE pt.project_id = p.id AND pt.completed_at IS NOT NULL AND pt.is_archived = 0) AS done_tasks,
               (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) AS total_members
        FROM projects p
        LEFT JOIN users u ON p.owner_id = u.id
        ORDER BY p.created_at DESC LIMIT 30`;
      projectParams = [];
    } else {
      projectQuery = `
        SELECT DISTINCT p.id, p.name, p.description, p.status, p.priority, p.start_date, p.due_date,
               u.name AS owner_name,
               (SELECT COUNT(*) FROM project_tasks pt WHERE pt.project_id = p.id AND pt.is_archived = 0) AS total_tasks,
               (SELECT COUNT(*) FROM project_tasks pt WHERE pt.project_id = p.id AND pt.completed_at IS NOT NULL AND pt.is_archived = 0) AS done_tasks
        FROM projects p
        LEFT JOIN users u ON p.owner_id = u.id
        LEFT JOIN project_members pm ON p.id = pm.project_id
        WHERE p.owner_id = ? OR pm.user_id = ?
        ORDER BY p.created_at DESC LIMIT 30`;
      projectParams = [user.id, user.id];
    }

    /* ── PROJECT TASKS ─────────────────────────────────────
       project_columns uses 'name' not 'title'.
       project_tasks has no 'status' column — derived from completed_at.
    ─────────────────────────────────────────────────────── */
    let ptQuery, ptParams;
    if (isAdmin) {
      ptQuery = `
        SELECT pt.id, pt.project_id, p.name AS project_name,
               pt.title, pt.description, pt.priority, pt.due_date,
               IF(pt.completed_at IS NOT NULL, 'done', 'pending') AS status,
               pt.completed_at, a.name AS assignee_name,
               pc.name AS column_name
        FROM project_tasks pt
        JOIN projects p ON pt.project_id = p.id
        JOIN project_columns pc ON pt.column_id = pc.id
        LEFT JOIN users a ON pt.assignee_id = a.id
        WHERE pt.is_archived = 0
        ORDER BY pt.created_at DESC LIMIT 80`;
      ptParams = [];
    } else {
      ptQuery = `
        SELECT DISTINCT pt.id, pt.project_id, p.name AS project_name,
               pt.title, pt.description, pt.priority, pt.due_date,
               IF(pt.completed_at IS NOT NULL, 'done', 'pending') AS status,
               pt.completed_at, a.name AS assignee_name,
               pc.name AS column_name
        FROM project_tasks pt
        JOIN projects p ON pt.project_id = p.id
        JOIN project_columns pc ON pt.column_id = pc.id
        LEFT JOIN users a ON pt.assignee_id = a.id
        LEFT JOIN project_members pm ON pt.project_id = pm.project_id
        WHERE pt.is_archived = 0 AND (p.owner_id = ? OR pm.user_id = ?)
        ORDER BY pt.created_at DESC LIMIT 80`;
      ptParams = [user.id, user.id];
    }

    /* ── EXECUTE ALL IN PARALLEL ─────────────────────────── */
    const [
      [tickets],
      [dailyJobs],
      [maintenance],
      [schedules],
      [projects],
      [projectTasks],
      [[ticketStats]],
      [userStats]
    ] = await Promise.all([
      db.query(ticketQuery, ticketParams),
      db.query(djQuery, djParams),
      db.query(maintQuery, maintParams),
      db.query(schedQuery, schedParams),
      db.query(projectQuery, projectParams),
      db.query(ptQuery, ptParams),
      db.query(`SELECT
        SUM(status = 'waiting')     AS waiting_tickets,
        SUM(status = 'accepted')    AS accepted_tickets,
        SUM(status = 'close')       AS closed_tickets,
        SUM(job_status = 'pending')     AS pending_jobs,
        SUM(job_status = 'on_progress') AS in_progress_jobs,
        SUM(job_status = 'complete')    AS completed_jobs,
        SUM(MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE())) AS tickets_this_month
        FROM tickets`),
      // Global User Stats (Total over all time)
      db.query(`
        SELECT u.id, u.name, u.role,
          (SELECT COUNT(*) FROM tickets t WHERE t.executor_id = u.id) AS total_tickets_executed,
          (SELECT COUNT(*) FROM tickets t WHERE t.created_by = u.id) AS total_tickets_created,
          (SELECT COUNT(*) FROM tickets t WHERE t.executor_id = u.id AND t.status != 'close') AS open_tickets_executed,
          (SELECT COUNT(*) FROM tickets t WHERE t.created_by = u.id AND t.status != 'close') AS open_tickets_created,
          (SELECT COUNT(*) FROM tickets t WHERE t.created_by = u.id AND MONTH(t.created_at) = MONTH(CURRENT_DATE()) AND YEAR(t.created_at) = YEAR(CURRENT_DATE())) AS tickets_created_this_month,
          (SELECT COUNT(*) FROM tickets t WHERE t.executor_id = u.id AND MONTH(t.created_at) = MONTH(CURRENT_DATE()) AND YEAR(t.created_at) = YEAR(CURRENT_DATE())) AS tickets_executed_this_month,
          (SELECT COUNT(*) FROM daily_jobs dj WHERE dj.user_id = u.id) AS total_daily_jobs,
          (SELECT COUNT(*) FROM maintenance_records m WHERE m.created_by = u.id) AS total_maintenance
        FROM users u
        WHERE u.status = 'active'
        ${isAdmin || isExecutor ? '' : 'AND u.id = ?'}
      `, isAdmin || isExecutor ? [] : [user.id]),
    ]);

    res.json({
      user: { id: user.id, name: user.name, role: user.role },
      data: {
        tickets,
        daily_jobs: dailyJobs,
        maintenance,
        maintenance_schedules: schedules,
        projects,
        project_tasks: projectTasks,
        system_stats: ticketStats,
        user_stats: userStats,
      },
    });
  } catch (err) {
    console.error('[AI Context ERROR]', err.message, err.stack);
    res.status(500).json({ message: 'Gagal mengambil data konteks AI', error: err.message });
  }
};

/**
 * GET /api/ai/search?q=keyword&type=projects|tickets|maintenance|daily_jobs|all
 * Dynamic search so the AI can look up specific records by keyword.
 */
exports.search = async (req, res) => {
  try {
    const user = req.user;
    const rawQ = (req.query.q || '').trim();
    if (!rawQ) return res.json({ query: '', results: {} });
    const q = `%${rawQ}%`;
    const type = req.query.type || 'all';
    const isAdmin = user.role === 'admin';
    const isExecutor = user.role === 'executor' || user.role === '4g3s';
    const results = {};

    if (type === 'all' || type === 'projects') {
      let pQuery, pParams;
      if (isAdmin) {
        pQuery = `
          SELECT p.id, p.name, p.description, p.status, p.priority, p.start_date, p.due_date,
                 u.name AS owner_name,
                 (SELECT COUNT(*) FROM project_tasks pt WHERE pt.project_id = p.id AND pt.is_archived = 0) AS total_tasks,
                 (SELECT COUNT(*) FROM project_tasks pt WHERE pt.project_id = p.id AND pt.completed_at IS NOT NULL) AS done_tasks,
                 (SELECT GROUP_CONCAT(u2.name SEPARATOR ', ')
                    FROM project_members pm2 JOIN users u2 ON pm2.user_id = u2.id
                   WHERE pm2.project_id = p.id) AS members
          FROM projects p LEFT JOIN users u ON p.owner_id = u.id
          WHERE p.name LIKE ? OR p.description LIKE ?
          LIMIT 10`;
        pParams = [q, q];
      } else {
        pQuery = `
          SELECT DISTINCT p.id, p.name, p.description, p.status, p.priority, p.start_date, p.due_date,
                 u.name AS owner_name,
                 (SELECT COUNT(*) FROM project_tasks pt WHERE pt.project_id = p.id AND pt.is_archived = 0) AS total_tasks
          FROM projects p
          LEFT JOIN users u ON p.owner_id = u.id
          LEFT JOIN project_members pm ON p.id = pm.project_id
          WHERE (p.owner_id = ? OR pm.user_id = ?) AND (p.name LIKE ? OR p.description LIKE ?)
          LIMIT 10`;
        pParams = [user.id, user.id, q, q];
      }
      const [rows] = await db.query(pQuery, pParams);
      results.projects = rows;

      // Fetch tasks for matched projects
      if (rows.length > 0) {
        const projectIds = rows.map(r => r.id);
        const [taskRows] = await db.query(`
          SELECT pt.id, pt.project_id, p.name AS project_name,
                 pt.title, pt.description, pt.priority, pt.due_date,
                 IF(pt.completed_at IS NOT NULL, 'done', 'pending') AS status,
                 pt.completed_at, a.name AS assignee_name,
                 pc.name AS column_name
          FROM project_tasks pt
          JOIN projects p ON pt.project_id = p.id
          JOIN project_columns pc ON pt.column_id = pc.id
          LEFT JOIN users a ON pt.assignee_id = a.id
          WHERE pt.project_id IN (?) AND pt.is_archived = 0
          ORDER BY pc.position ASC, pt.position ASC
          LIMIT 100
        `, [projectIds]);
        results.project_tasks = taskRows;
      }
    }

    if (type === 'all' || type === 'tickets') {
      let tQuery, tParams;
      if (isAdmin) {
        tQuery = `
          SELECT t.id, t.request_id, t.title, t.description, t.category, t.priority,
                 t.status, t.job_status, t.lokasi, t.device, t.created_at,
                 u.name AS requester_name, e.name AS executor_name
          FROM tickets t
          LEFT JOIN users u ON t.created_by = u.id
          LEFT JOIN users e ON t.executor_id = e.id
          WHERE t.title LIKE ? OR t.description LIKE ? OR t.request_id LIKE ?
          ORDER BY t.created_at DESC LIMIT 20`;
        tParams = [q, q, q];
      } else {
        tQuery = `
          SELECT id, request_id, title, description, category, priority,
                 status, job_status, lokasi, device, created_at
          FROM tickets
          WHERE created_by = ? AND (title LIKE ? OR description LIKE ? OR request_id LIKE ?)
          ORDER BY created_at DESC LIMIT 20`;
        tParams = [user.id, q, q, q];
      }
      const [rows] = await db.query(tQuery, tParams);
      results.tickets = rows;
    }

    if (type === 'all' || type === 'maintenance') {
      let mQuery, mParams;
      if (isAdmin || isExecutor) {
        mQuery = `
          SELECT m.id, m.title, m.description, m.type, m.status, m.priority,
                 m.shift, m.work_date, m.started_at, m.completed_at, m.created_at,
                 mc.name AS machine_name, mc.machine_code,
                 u.name AS user_name
          FROM maintenance_records m
          LEFT JOIN machines mc ON m.machine_id = mc.id
          LEFT JOIN users u ON m.created_by = u.id
          WHERE m.title LIKE ? OR m.description LIKE ? OR mc.name LIKE ?
          ORDER BY m.created_at DESC LIMIT 20`;
        mParams = [q, q, q];
      } else {
        mQuery = `
          SELECT m.id, m.title, m.description, m.type, m.status, m.priority,
                 m.shift, m.work_date, m.started_at, m.completed_at, m.created_at,
                 mc.name AS machine_name, mc.machine_code
          FROM maintenance_records m
          LEFT JOIN machines mc ON m.machine_id = mc.id
          WHERE m.created_by = ? AND (m.title LIKE ? OR m.description LIKE ? OR mc.name LIKE ?)
          ORDER BY m.created_at DESC LIMIT 15`;
        mParams = [user.id, q, q, q];
      }
      const [rows] = await db.query(mQuery, mParams);
      results.maintenance = rows;

      // Also search schedules
      let sQuery, sParams;
      if (isAdmin || isExecutor) {
        sQuery = `
          SELECT ms.id, ms.scheduled_at, ms.start_date, ms.end_date, ms.status, ms.notes,
                 ms.actual_started_at, ms.actual_completed_at,
                 mc.name AS machine_name, mc.machine_code, mc.location AS machine_location,
                 u.name AS pic_name,
                 CASE
                   WHEN ms.status IN ('scheduled','in_progress') AND ms.end_date < CURDATE()
                     THEN DATEDIFF(CURDATE(), ms.end_date)
                   ELSE 0
                 END AS overdue_days,
                 CASE
                   WHEN ms.status IN ('scheduled','in_progress') AND ms.scheduled_at < NOW()
                     THEN TIMESTAMPDIFF(HOUR, ms.scheduled_at, NOW())
                   ELSE 0
                 END AS overdue_hours
          FROM machine_schedules ms
          LEFT JOIN machines mc ON ms.machine_id = mc.id
          LEFT JOIN users u ON ms.pic_user_id = u.id
          WHERE mc.name LIKE ? OR ms.notes LIKE ?
          ORDER BY ms.scheduled_at DESC LIMIT 20`;
        sParams = [q, q];
      } else {
        sQuery = `
          SELECT ms.id, ms.scheduled_at, ms.start_date, ms.end_date, ms.status, ms.notes,
                 mc.name AS machine_name, mc.machine_code,
                 CASE
                   WHEN ms.status IN ('scheduled','in_progress') AND ms.end_date < CURDATE()
                     THEN DATEDIFF(CURDATE(), ms.end_date)
                   ELSE 0
                 END AS overdue_days
          FROM machine_schedules ms
          LEFT JOIN machines mc ON ms.machine_id = mc.id
          WHERE (ms.pic_user_id = ? OR ms.created_by = ?) AND (mc.name LIKE ? OR ms.notes LIKE ?)
          ORDER BY ms.scheduled_at DESC LIMIT 15`;
        sParams = [user.id, user.id, q, q];
      }
      const [schedRows] = await db.query(sQuery, sParams);
      results.maintenance_schedules = schedRows;
    }

    if (type === 'all' || type === 'daily_jobs') {
      let djQuery, djParams;
      if (isAdmin) {
        djQuery = `
          SELECT dj.id, dj.title, dj.description, dj.category, dj.status, dj.priority,
                 dj.shift, dj.job_date, dj.location, u.name AS user_name
          FROM daily_jobs dj LEFT JOIN users u ON dj.user_id = u.id
          WHERE dj.title LIKE ? OR dj.description LIKE ?
          ORDER BY dj.job_date DESC LIMIT 15`;
        djParams = [q, q];
      } else {
        djQuery = `
          SELECT id, title, description, category, status, priority, shift, job_date, location
          FROM daily_jobs
          WHERE user_id = ? AND (title LIKE ? OR description LIKE ?)
          ORDER BY job_date DESC LIMIT 15`;
        djParams = [user.id, q, q];
      }
      const [rows] = await db.query(djQuery, djParams);
      results.daily_jobs = rows;
    }

    res.json({ query: rawQ, results });
  } catch (err) {
    console.error('[AI Search ERROR]', err.message, err.stack);
    res.status(500).json({ message: 'Gagal mencari data', error: err.message });
  }
};

// ─── POST /api/ai/chat — Groq LLaMA ────────────────────────────────
/**
 * Body: { messages: [{role, content}], systemPrompt: string }
 * Response: { text: string, model: string }
 */
exports.chat = async (req, res) => {
  try {
    const { messages, systemPrompt } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ message: 'messages harus berupa array tidak kosong' });
    }

    const data = await groqChat(messages, systemPrompt || '');
    const text = data.choices?.[0]?.message?.content;

    if (!text) throw new Error('Respons kosong dari Groq');

    res.json({ text, model: data.model, usage: data.usage });
  } catch (e) {
    console.error('[AI Chat ERROR]', e.message);
    res.status(500).json({ message: e.message || 'Gagal memanggil AI' });
  }
};
