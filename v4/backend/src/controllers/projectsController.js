// /**
//  * projectsController.js
//  * ─────────────────────
//  * Modul Project Tasking — terpisah dari sistem ticket.
//  * Semua fungsi dibuat additive; tidak ada perubahan ke controller existing.
//  *
//  * Konsep role dalam project:
//  *   - Admin sistem  → bisa CREATE project, tambah anggota siapapun
//  *   - Manager proj  → bisa manage task & anggota dalam project-nya
//  *   - Member proj   → bisa buat & update task yang di-assign ke dirinya
//  *   - Viewer proj   → hanya READ
//  *   - Non-member    → 403 untuk semua operasi project private
//  */

// const db = require('../config/db');

// /* ── Helpers ────────────────────────────────────────────────────── */

// /** Cek apakah user adalah anggota project; kembalikan membership row atau null */
// async function getMembership(projectId, userId) {
//   const [[row]] = await db.query(
//     'SELECT * FROM project_members WHERE project_id=? AND user_id=?',
//     [projectId, userId]
//   );
//   return row || null;
// }

// /** Pastikan user bisa akses project (member atau admin sistem) */
// async function assertAccess(projectId, userId, systemRole, minProjRole = null) {
//   if (systemRole === 'admin') return true; // admin sistem full access
//   const m = await getMembership(projectId, userId);
//   if (!m) return false;
//   if (!minProjRole) return true;
//   const hierarchy = { viewer: 0, member: 1, manager: 2 };
//   return hierarchy[m.project_role] >= hierarchy[minProjRole];
// }

// /** Tulis activity log */
// async function logActivity(projectId, userId, action, detail = null, taskId = null) {
//   try {
//     await db.query(
//       'INSERT INTO project_activity (project_id, task_id, user_id, action, detail) VALUES (?,?,?,?,?)',
//       [projectId, taskId || null, userId, action, detail ? JSON.stringify(detail) : null]
//     );
//   } catch {}
// }

// /** Buat kolom default saat project baru dibuat */
// const DEFAULT_COLUMNS = [
//   { name: 'Todo',        color: '#8E8E93', position: 0 },
//   { name: 'In Progress', color: '#007AFF', position: 1 },
//   { name: 'Review',      color: '#FF9500', position: 2 },
//   { name: 'Done',        color: '#34C759', position: 3 },
// ];

// async function createDefaultColumns(projectId) {
//   const values = DEFAULT_COLUMNS.map(c => [projectId, c.name, c.color, c.position]);
//   await db.query(
//     'INSERT INTO project_columns (project_id, name, color, position) VALUES ?',
//     [values]
//   );
// }


// /* ══════════════════════════════════════════════════════════════════
//    PROJECTS
// ══════════════════════════════════════════════════════════════════ */

// /** GET /api/projects — list project yang dapat diakses user */
// exports.listProjects = async (req, res) => {
//   try {
//     const { id: uid, role } = req.user;
//     const { status, q, page = 1, limit = 20 } = req.query;
//     const offset = (page - 1) * limit;

//     let where = '';
//     const params = [];

//     if (role === 'admin') {
//       // Admin melihat semua project
//       where = 'WHERE 1=1';
//     } else {
//       // User/Executor hanya melihat project yang mereka ikuti
//       where = 'WHERE pm.user_id=?';
//       params.push(uid);
//     }

//     if (status) { where += ' AND p.status=?'; params.push(status); }
//     if (q)      { where += ' AND p.name LIKE ?'; params.push(`%${q}%`); }

//     const joinClause = role !== 'admin'
//       ? 'JOIN project_members pm ON pm.project_id=p.id'
//       : 'LEFT JOIN project_members pm ON pm.project_id=p.id AND pm.user_id=' + uid;

//     const baseQuery = `
//       SELECT DISTINCT
//         p.*,
//         u.name owner_name,
//         COUNT(DISTINCT pt.id)  AS task_count,
//         COUNT(DISTINCT pm2.id) AS member_count,
//         pm.project_role AS my_role
//       FROM projects p
//       ${joinClause}
//       LEFT JOIN users u             ON u.id = p.owner_id
//       LEFT JOIN project_tasks pt    ON pt.project_id = p.id AND pt.is_archived = 0
//       LEFT JOIN project_members pm2 ON pm2.project_id = p.id
//       ${where}
//       GROUP BY p.id, pm.project_role
//       ORDER BY p.updated_at DESC
//       LIMIT ? OFFSET ?
//     `;

//     const countQuery = `
//       SELECT COUNT(DISTINCT p.id) total
//       FROM projects p
//       ${joinClause}
//       ${where}
//     `;

//     const [rows]      = await db.query(baseQuery,  [...params, +limit, +offset]);
//     const [[{ total }]] = await db.query(countQuery, params);

//     res.json({ rows, total: +total, page: +page, pages: Math.ceil(total / limit) });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** GET /api/projects/:id — detail project + columns + member list */
// exports.getProject = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+id, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Anda bukan anggota project ini' });

//     const [[project]] = await db.query(
//       `SELECT p.*, u.name owner_name
//        FROM projects p LEFT JOIN users u ON u.id=p.owner_id
//        WHERE p.id=?`, [id]
//     );
//     if (!project) return res.status(404).json({ message: 'Project tidak ditemukan' });

//     const [columns] = await db.query(
//       'SELECT * FROM project_columns WHERE project_id=? ORDER BY position',
//       [id]
//     );

//     const [members] = await db.query(
//       `SELECT pm.*, u.name, u.nip, u.email, u.no_wa, u.role system_role
//        FROM project_members pm JOIN users u ON u.id=pm.user_id
//        WHERE pm.project_id=? ORDER BY pm.project_role, u.name`,
//       [id]
//     );

//     const [labels] = await db.query(
//       'SELECT * FROM project_labels WHERE project_id=?', [id]
//     );

//     // My role in this project
//     const me = members.find(m => m.user_id === uid);
//     project.my_role = role === 'admin' ? 'manager' : (me?.project_role || 'viewer');

//     res.json({ ...project, columns, members, labels });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** POST /api/projects — admin only */
// exports.createProject = async (req, res) => {
//   try {
//     const { id: uid } = req.user;
//     const {
//       name, description, status = 'active', priority = 'medium',
//       color = '#007AFF', icon = 'folder', start_date, due_date,
//     } = req.body;

//     if (!name?.trim()) return res.status(400).json({ message: 'Nama project wajib diisi' });

//     const [r] = await db.query(
//       `INSERT INTO projects (name, description, status, priority, color, icon, start_date, due_date, owner_id)
//        VALUES (?,?,?,?,?,?,?,?,?)`,
//       [name.trim(), description || null, status, priority, color, icon,
//        start_date || null, due_date || null, uid]
//     );
//     const projectId = r.insertId;

//     // Auto-add creator as manager
//     await db.query(
//       'INSERT INTO project_members (project_id, user_id, project_role) VALUES (?,?,?)',
//       [projectId, uid, 'manager']
//     );

//     // Create default kanban columns
//     await createDefaultColumns(projectId);

//     // Create default labels
//     const defaultLabels = [
//       ['Bug',     '#FF3B30'],
//       ['Feature', '#007AFF'],
//       ['Design',  '#AF52DE'],
//       ['Docs',    '#34C759'],
//     ];
//     if (defaultLabels.length) {
//       await db.query(
//         'INSERT INTO project_labels (project_id, name, color) VALUES ?',
//         [defaultLabels.map(([name, color]) => [projectId, name, color])]
//       );
//     }

//     await logActivity(projectId, uid, 'project_created', { name });

//     res.status(201).json({ message: 'Project berhasil dibuat', id: projectId });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** PUT /api/projects/:id — admin atau manager project */
// exports.updateProject = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+id, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     const {
//       name, description, status, priority, color, icon, start_date, due_date,
//     } = req.body;

//     await db.query(
//       `UPDATE projects SET
//         name=COALESCE(?,name), description=COALESCE(?,description),
//         status=COALESCE(?,status), priority=COALESCE(?,priority),
//         color=COALESCE(?,color), icon=COALESCE(?,icon),
//         start_date=COALESCE(?,start_date), due_date=COALESCE(?,due_date),
//         updated_at=NOW()
//        WHERE id=?`,
//       [name||null, description||null, status||null, priority||null,
//        color||null, icon||null, start_date||null, due_date||null, id]
//     );

//     await logActivity(+id, uid, 'project_updated', { fields: Object.keys(req.body) });
//     res.json({ message: 'Project diperbarui' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** DELETE /api/projects/:id — admin sistem only */
// exports.deleteProject = async (req, res) => {
//   try {
//     const { id } = req.params;
//     await db.query('DELETE FROM projects WHERE id=?', [id]);
//     res.json({ message: 'Project dihapus' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /* ══════════════════════════════════════════════════════════════════
//    MEMBERS
// ══════════════════════════════════════════════════════════════════ */

// /** POST /api/projects/:id/members — tambah member (admin atau manager) */
// exports.addMember = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;
//     const { user_id, project_role = 'member' } = req.body;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     if (!user_id) return res.status(400).json({ message: 'user_id wajib diisi' });

//     // Cek user ada
//     const [[user]] = await db.query('SELECT id, name FROM users WHERE id=?', [user_id]);
//     if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

//     await db.query(
//       `INSERT INTO project_members (project_id, user_id, project_role)
//        VALUES (?,?,?)
//        ON DUPLICATE KEY UPDATE project_role=VALUES(project_role)`,
//       [projectId, user_id, project_role]
//     );

//     await logActivity(+projectId, uid, 'member_added', { user_id, user_name: user.name, project_role });
//     res.status(201).json({ message: `${user.name} ditambahkan sebagai ${project_role}` });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** PUT /api/projects/:id/members/:userId — update project_role */
// exports.updateMemberRole = async (req, res) => {
//   try {
//     const { id: projectId, userId } = req.params;
//     const { id: uid, role } = req.user;
//     const { project_role } = req.body;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     await db.query(
//       'UPDATE project_members SET project_role=? WHERE project_id=? AND user_id=?',
//       [project_role, projectId, userId]
//     );

//     await logActivity(+projectId, uid, 'member_role_updated', { user_id: +userId, project_role });
//     res.json({ message: 'Role member diperbarui' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** DELETE /api/projects/:id/members/:userId — keluarkan member */
// exports.removeMember = async (req, res) => {
//   try {
//     const { id: projectId, userId } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     await db.query(
//       'DELETE FROM project_members WHERE project_id=? AND user_id=?',
//       [projectId, userId]
//     );

//     await logActivity(+projectId, uid, 'member_removed', { user_id: +userId });
//     res.json({ message: 'Member dikeluarkan dari project' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /* ══════════════════════════════════════════════════════════════════
//    KANBAN COLUMNS
// ══════════════════════════════════════════════════════════════════ */

// /** GET /api/projects/:id/columns — kolom beserta tasks (board view) */
// exports.getBoard = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+projectId, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Access denied' });

//     const [columns] = await db.query(
//       'SELECT * FROM project_columns WHERE project_id=? ORDER BY position',
//       [projectId]
//     );

//     // Fetch tasks per column dengan info assignee dan labels
//     const [tasks] = await db.query(
//       `SELECT
//          pt.*,
//          u_a.name  assignee_name,
//          u_a.nip   assignee_nip,
//          u_r.name  reporter_name,
//          GROUP_CONCAT(pl.id  ORDER BY pl.name SEPARATOR ',') label_ids,
//          GROUP_CONCAT(pl.name ORDER BY pl.name SEPARATOR ',') label_names,
//          GROUP_CONCAT(pl.color ORDER BY pl.name SEPARATOR ',') label_colors
//        FROM project_tasks pt
//        LEFT JOIN users u_a          ON u_a.id = pt.assignee_id
//        LEFT JOIN users u_r          ON u_r.id = pt.reporter_id
//        LEFT JOIN project_task_labels ptl ON ptl.task_id = pt.id
//        LEFT JOIN project_labels pl  ON pl.id = ptl.label_id
//        WHERE pt.project_id=? AND pt.is_archived=0
//        GROUP BY pt.id
//        ORDER BY pt.column_id, pt.position`,
//       [projectId]
//     );

//     // Map tasks ke kolom
//     const tasksByCol = {};
//     for (const col of columns) tasksByCol[col.id] = [];
//     for (const t of tasks) {
//       if (tasksByCol[t.column_id]) {
//         // Parse labels
//         t.labels = t.label_ids
//           ? t.label_ids.split(',').map((lid, i) => ({
//               id:    +lid,
//               name:  t.label_names.split(',')[i],
//               color: t.label_colors.split(',')[i],
//             }))
//           : [];
//         delete t.label_ids; delete t.label_names; delete t.label_colors;
//         tasksByCol[t.column_id].push(t);
//       }
//     }

//     const board = columns.map(col => ({
//       ...col,
//       tasks: tasksByCol[col.id] || [],
//     }));

//     res.json(board);
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** POST /api/projects/:id/columns — tambah kolom baru */
// exports.addColumn = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;
//     const { name, color = '#8E8E93', task_limit } = req.body;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });
//     if (!name?.trim()) return res.status(400).json({ message: 'Nama kolom wajib' });

//     // Posisi = max+1
//     const [[{ maxPos }]] = await db.query(
//       'SELECT COALESCE(MAX(position),0) maxPos FROM project_columns WHERE project_id=?',
//       [projectId]
//     );

//     const [r] = await db.query(
//       'INSERT INTO project_columns (project_id, name, color, position, task_limit) VALUES (?,?,?,?,?)',
//       [projectId, name.trim(), color, +maxPos + 1, task_limit || null]
//     );

//     await logActivity(+projectId, uid, 'column_added', { name: name.trim() });
//     res.status(201).json({ message: 'Kolom ditambahkan', id: r.insertId });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** PUT /api/projects/:id/columns/:colId — rename / recolor kolom */
// exports.updateColumn = async (req, res) => {
//   try {
//     const { id: projectId, colId } = req.params;
//     const { id: uid, role } = req.user;
//     const { name, color, position, task_limit } = req.body;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     await db.query(
//       `UPDATE project_columns
//        SET name=COALESCE(?,name), color=COALESCE(?,color),
//            position=COALESCE(?,position), task_limit=COALESCE(?,task_limit)
//        WHERE id=? AND project_id=?`,
//       [name||null, color||null, position??null, task_limit??null, colId, projectId]
//     );

//     res.json({ message: 'Kolom diperbarui' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** DELETE /api/projects/:id/columns/:colId */
// exports.deleteColumn = async (req, res) => {
//   try {
//     const { id: projectId, colId } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     // Cek apakah masih ada task
//     const [[{ cnt }]] = await db.query(
//       'SELECT COUNT(*) cnt FROM project_tasks WHERE column_id=? AND is_archived=0',
//       [colId]
//     );
//     if (cnt > 0) return res.status(400).json({ message: 'Pindahkan atau hapus semua task di kolom ini dulu' });

//     await db.query('DELETE FROM project_columns WHERE id=? AND project_id=?', [colId, projectId]);
//     res.json({ message: 'Kolom dihapus' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /* ══════════════════════════════════════════════════════════════════
//    TASKS
// ══════════════════════════════════════════════════════════════════ */

// /** GET /api/projects/:id/tasks — list tasks (with filters) */
// exports.listTasks = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;
//     const { column_id, assignee_id, priority, q, archived = '0' } = req.query;

//     const ok = await assertAccess(+projectId, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Access denied' });

//     let where = 'WHERE pt.project_id=? AND pt.is_archived=?';
//     const params = [projectId, archived === '1' ? 1 : 0];

//     if (column_id)   { where += ' AND pt.column_id=?';   params.push(column_id); }
//     if (assignee_id) { where += ' AND pt.assignee_id=?'; params.push(assignee_id); }
//     if (priority)    { where += ' AND pt.priority=?';    params.push(priority); }
//     if (q)           { where += ' AND pt.title LIKE ?';  params.push(`%${q}%`); }

//     const [tasks] = await db.query(
//       `SELECT pt.*,
//          c.name  column_name, c.color column_color,
//          u_a.name assignee_name,
//          u_r.name reporter_name
//        FROM project_tasks pt
//        JOIN project_columns c   ON c.id = pt.column_id
//        LEFT JOIN users u_a      ON u_a.id = pt.assignee_id
//        LEFT JOIN users u_r      ON u_r.id = pt.reporter_id
//        ${where}
//        ORDER BY pt.column_id, pt.position`,
//       params
//     );

//     res.json(tasks);
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** GET /api/projects/:id/tasks/:taskId — detail task + comments + labels */
// exports.getTask = async (req, res) => {
//   try {
//     const { id: projectId, taskId } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+projectId, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Access denied' });

//     const [[task]] = await db.query(
//       `SELECT pt.*,
//          c.name column_name, c.color column_color,
//          u_a.name assignee_name, u_a.nip assignee_nip, u_a.no_wa assignee_wa,
//          u_r.name reporter_name
//        FROM project_tasks pt
//        JOIN project_columns c ON c.id = pt.column_id
//        LEFT JOIN users u_a    ON u_a.id = pt.assignee_id
//        LEFT JOIN users u_r    ON u_r.id = pt.reporter_id
//        WHERE pt.id=? AND pt.project_id=?`,
//       [taskId, projectId]
//     );
//     if (!task) return res.status(404).json({ message: 'Task tidak ditemukan' });

//     const [labels] = await db.query(
//       `SELECT pl.* FROM project_labels pl
//        JOIN project_task_labels ptl ON ptl.label_id=pl.id
//        WHERE ptl.task_id=?`,
//       [taskId]
//     );

//     const [comments] = await db.query(
//       `SELECT ptc.*, u.name uname, u.role urole
//        FROM project_task_comments ptc JOIN users u ON u.id=ptc.user_id
//        WHERE ptc.task_id=? ORDER BY ptc.created_at ASC`,
//       [taskId]
//     );

//     res.json({ ...task, labels, comments });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** POST /api/projects/:id/tasks — buat task baru */
// exports.createTask = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;
//     const {
//       column_id, title, description, priority = 'medium',
//       assignee_id, due_date, estimated_h, cover_color, label_ids = [],
//     } = req.body;

//     // Member bisa buat task, viewer tidak
//     const ok = await assertAccess(+projectId, uid, role, 'member');
//     if (!ok) return res.status(403).json({ message: 'Viewer tidak bisa membuat task' });

//     if (!title?.trim()) return res.status(400).json({ message: 'Judul task wajib diisi' });
//     if (!column_id)     return res.status(400).json({ message: 'column_id wajib diisi' });

//     // Validasi column milik project ini
//     const [[col]] = await db.query(
//       'SELECT id FROM project_columns WHERE id=? AND project_id=?', [column_id, projectId]
//     );
//     if (!col) return res.status(400).json({ message: 'Kolom tidak valid' });

//     // Posisi = max+1 dalam kolom
//     const [[{ maxPos }]] = await db.query(
//       'SELECT COALESCE(MAX(position),0) maxPos FROM project_tasks WHERE column_id=? AND is_archived=0',
//       [column_id]
//     );

//     // Validasi assignee adalah anggota project
//     if (assignee_id) {
//       const [[mem]] = await db.query(
//         'SELECT id FROM project_members WHERE project_id=? AND user_id=?',
//         [projectId, assignee_id]
//       );
//       if (!mem && role !== 'admin')
//         return res.status(400).json({ message: 'Assignee harus anggota project' });
//     }

//     const [r] = await db.query(
//       `INSERT INTO project_tasks
//          (project_id, column_id, title, description, priority, assignee_id,
//           reporter_id, due_date, estimated_h, cover_color, position)
//        VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
//       [projectId, column_id, title.trim(), description || null, priority,
//        assignee_id || null, uid, due_date || null,
//        estimated_h || null, cover_color || null, +maxPos + 1]
//     );
//     const taskId = r.insertId;

//     // Attach labels
//     if (label_ids.length) {
//       await db.query(
//         'INSERT IGNORE INTO project_task_labels (task_id, label_id) VALUES ?',
//         [label_ids.map(lid => [taskId, lid])]
//       );
//     }

//     await logActivity(+projectId, uid, 'task_created', { title: title.trim(), column_id }, taskId);

//     res.status(201).json({ message: 'Task berhasil dibuat', id: taskId });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** PUT /api/projects/:id/tasks/:taskId — update task (termasuk move kolom) */
// exports.updateTask = async (req, res) => {
//   try {
//     const { id: projectId, taskId } = req.params;
//     const { id: uid, role } = req.user;
//     const {
//       column_id, title, description, priority, assignee_id,
//       due_date, estimated_h, actual_h, cover_color,
//       is_archived, position, label_ids,
//     } = req.body;

//     // Member bisa update task-nya sendiri; manager bisa update semua
//     const m = await getMembership(+projectId, uid);
//     const isAdmin = role === 'admin';
//     const isManager = m?.project_role === 'manager';

//     if (!isAdmin && !isManager) {
//       // Member hanya bisa update task yang di-assign ke mereka
//       const [[task]] = await db.query(
//         'SELECT assignee_id, reporter_id FROM project_tasks WHERE id=? AND project_id=?',
//         [taskId, projectId]
//       );
//       if (!task) return res.status(404).json({ message: 'Task tidak ditemukan' });
//       if (task.assignee_id !== uid && task.reporter_id !== uid)
//         return res.status(403).json({ message: 'Anda hanya bisa update task milik Anda' });
//     }

//     // Jika pindah kolom, perlu validasi kolom tujuan
//     if (column_id) {
//       const [[col]] = await db.query(
//         'SELECT id FROM project_columns WHERE id=? AND project_id=?', [column_id, projectId]
//       );
//       if (!col) return res.status(400).json({ message: 'Kolom tujuan tidak valid' });
//     }

//     // completed_at logic
//     let completedAt = undefined;
//     if (column_id) {
//       const [[targetCol]] = await db.query('SELECT name FROM project_columns WHERE id=?', [column_id]);
//       completedAt = targetCol?.name?.toLowerCase() === 'done' ? 'NOW()' : null;
//     }

//     const fields = [];
//     const vals   = [];
//     const addField = (f, v) => { if (v !== undefined) { fields.push(`${f}=?`); vals.push(v); } };

//     addField('column_id',    column_id);
//     addField('title',        title?.trim());
//     addField('description',  description);
//     addField('priority',     priority);
//     addField('assignee_id',  assignee_id);
//     addField('due_date',     due_date);
//     addField('estimated_h',  estimated_h);
//     addField('actual_h',     actual_h);
//     addField('cover_color',  cover_color);
//     addField('is_archived',  is_archived !== undefined ? +is_archived : undefined);
//     addField('position',     position);

//     if (completedAt === 'NOW()') {
//       fields.push('completed_at=NOW()');
//     } else if (completedAt === null && column_id) {
//       fields.push('completed_at=NULL');
//     }

//     if (fields.length) {
//       fields.push('updated_at=NOW()');
//       await db.query(
//         `UPDATE project_tasks SET ${fields.join(',')} WHERE id=? AND project_id=?`,
//         [...vals, taskId, projectId]
//       );
//     }

//     // Update labels jika dikirim
//     if (Array.isArray(label_ids)) {
//       await db.query('DELETE FROM project_task_labels WHERE task_id=?', [taskId]);
//       if (label_ids.length) {
//         await db.query(
//           'INSERT IGNORE INTO project_task_labels (task_id, label_id) VALUES ?',
//           [label_ids.map(lid => [+taskId, lid])]
//         );
//       }
//     }

//     const logDetail = { updated_fields: Object.keys(req.body) };
//     if (column_id) logDetail.moved_to_column = column_id;
//     await logActivity(+projectId, uid, 'task_updated', logDetail, +taskId);

//     res.json({ message: 'Task diperbarui' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** POST /api/projects/:id/tasks/reorder — drag-and-drop reorder */
// exports.reorderTasks = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;
//     // tasks: [{ id, column_id, position }]
//     const { tasks } = req.body;

//     const ok = await assertAccess(+projectId, uid, role, 'member');
//     if (!ok) return res.status(403).json({ message: 'Access denied' });

//     if (!Array.isArray(tasks) || !tasks.length)
//       return res.status(400).json({ message: 'Array tasks wajib diisi' });

//     // Batch update
//     for (const t of tasks) {
//       await db.query(
//         'UPDATE project_tasks SET column_id=?, position=?, updated_at=NOW() WHERE id=? AND project_id=?',
//         [t.column_id, t.position, t.id, projectId]
//       );
//     }

//     res.json({ message: 'Urutan task diperbarui' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** DELETE /api/projects/:id/tasks/:taskId */
// exports.deleteTask = async (req, res) => {
//   try {
//     const { id: projectId, taskId } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     await db.query('DELETE FROM project_tasks WHERE id=? AND project_id=?', [taskId, projectId]);
//     await logActivity(+projectId, uid, 'task_deleted', { task_id: +taskId });

//     res.json({ message: 'Task dihapus' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /* ══════════════════════════════════════════════════════════════════
//    TASK COMMENTS
// ══════════════════════════════════════════════════════════════════ */

// /** POST /api/projects/:id/tasks/:taskId/comments */
// exports.addComment = async (req, res) => {
//   try {
//     const { id: projectId, taskId } = req.params;
//     const { id: uid, role } = req.user;
//     const { message } = req.body;

//     const ok = await assertAccess(+projectId, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Access denied' });
//     if (!message?.trim()) return res.status(400).json({ message: 'Komentar kosong' });

//     const [r] = await db.query(
//       'INSERT INTO project_task_comments (task_id, user_id, message) VALUES (?,?,?)',
//       [taskId, uid, message.trim()]
//     );

//     await logActivity(+projectId, uid, 'comment_added', { task_id: +taskId }, +taskId);
//     res.status(201).json({ message: 'Komentar ditambahkan', id: r.insertId });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** PUT /api/projects/:id/tasks/:taskId/comments/:commentId */
// exports.updateComment = async (req, res) => {
//   try {
//     const { taskId, commentId } = req.params;
//     const { id: uid } = req.user;
//     const { message } = req.body;

//     if (!message?.trim()) return res.status(400).json({ message: 'Komentar kosong' });

//     const [[c]] = await db.query('SELECT user_id FROM project_task_comments WHERE id=?', [commentId]);
//     if (!c) return res.status(404).json({ message: 'Komentar tidak ditemukan' });
//     if (c.user_id !== uid)
//       return res.status(403).json({ message: 'Hanya pembuat komentar yang bisa mengedit' });

//     await db.query(
//       'UPDATE project_task_comments SET message=?, updated_at=NOW() WHERE id=?',
//       [message.trim(), commentId]
//     );
//     res.json({ message: 'Komentar diperbarui' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** DELETE /api/projects/:id/tasks/:taskId/comments/:commentId */
// exports.deleteComment = async (req, res) => {
//   try {
//     const { id: projectId, commentId } = req.params;
//     const { id: uid, role } = req.user;

//     const [[c]] = await db.query('SELECT user_id FROM project_task_comments WHERE id=?', [commentId]);
//     if (!c) return res.status(404).json({ message: 'Komentar tidak ditemukan' });

//     const canDelete = c.user_id === uid || role === 'admin'
//       || await assertAccess(+projectId, uid, role, 'manager');

//     if (!canDelete) return res.status(403).json({ message: 'Tidak bisa menghapus komentar ini' });

//     await db.query('DELETE FROM project_task_comments WHERE id=?', [commentId]);
//     res.json({ message: 'Komentar dihapus' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /* ══════════════════════════════════════════════════════════════════
//    LABELS
// ══════════════════════════════════════════════════════════════════ */

// /** POST /api/projects/:id/labels */
// exports.addLabel = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;
//     const { name, color = '#34C759' } = req.body;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });
//     if (!name?.trim()) return res.status(400).json({ message: 'Nama label wajib' });

//     const [r] = await db.query(
//       'INSERT IGNORE INTO project_labels (project_id, name, color) VALUES (?,?,?)',
//       [projectId, name.trim(), color]
//     );
//     res.status(201).json({ message: 'Label ditambahkan', id: r.insertId });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** PUT /api/projects/:id/labels/:labelId */
// exports.updateLabel = async (req, res) => {
//   try {
//     const { id: projectId, labelId } = req.params;
//     const { id: uid, role } = req.user;
//     const { name, color } = req.body;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     await db.query(
//       'UPDATE project_labels SET name=COALESCE(?,name), color=COALESCE(?,color) WHERE id=? AND project_id=?',
//       [name||null, color||null, labelId, projectId]
//     );
//     res.json({ message: 'Label diperbarui' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /** DELETE /api/projects/:id/labels/:labelId */
// exports.deleteLabel = async (req, res) => {
//   try {
//     const { id: projectId, labelId } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+projectId, uid, role, 'manager');
//     if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

//     await db.query('DELETE FROM project_labels WHERE id=? AND project_id=?', [labelId, projectId]);
//     res.json({ message: 'Label dihapus' });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /* ══════════════════════════════════════════════════════════════════
//    ACTIVITY LOG
// ══════════════════════════════════════════════════════════════════ */

// /** GET /api/projects/:id/activity */
// exports.getActivity = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;
//     const { page = 1, limit = 30 } = req.query;
//     const offset = (page - 1) * limit;

//     const ok = await assertAccess(+projectId, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Access denied' });

//     const [rows] = await db.query(
//       `SELECT pa.*, u.name uname, u.role urole, pt.title task_title
//        FROM project_activity pa
//        JOIN users u ON u.id=pa.user_id
//        LEFT JOIN project_tasks pt ON pt.id=pa.task_id
//        WHERE pa.project_id=?
//        ORDER BY pa.created_at DESC
//        LIMIT ? OFFSET ?`,
//       [projectId, +limit, +offset]
//     );

//     const [[{ total }]] = await db.query(
//       'SELECT COUNT(*) total FROM project_activity WHERE project_id=?', [projectId]
//     );

//     // Parse detail JSON
//     const parsed = rows.map(r => ({
//       ...r,
//       detail: r.detail ? (() => { try { return JSON.parse(r.detail); } catch { return r.detail; } })() : null,
//     }));

//     res.json({ rows: parsed, total: +total, page: +page });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /* ══════════════════════════════════════════════════════════════════
//    STATS / SUMMARY
// ══════════════════════════════════════════════════════════════════ */

// /** GET /api/projects/:id/stats */
// exports.getStats = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+projectId, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Access denied' });

//     const [[totals]] = await db.query(
//       `SELECT
//          COUNT(*) total,
//          SUM(is_archived=0) active,
//          SUM(is_archived=1) archived,
//          SUM(is_archived=0 AND priority='critical') critical,
//          SUM(is_archived=0 AND priority='high') high_count,
//          SUM(completed_at IS NOT NULL AND is_archived=0) completed,
//          SUM(due_date < CURDATE() AND is_archived=0 AND completed_at IS NULL) overdue
//        FROM project_tasks WHERE project_id=?`,
//       [projectId]
//     );

//     // By column
//     const [byColumn] = await db.query(
//       `SELECT c.id, c.name, c.color, COUNT(pt.id) task_count
//        FROM project_columns c
//        LEFT JOIN project_tasks pt ON pt.column_id=c.id AND pt.is_archived=0
//        WHERE c.project_id=?
//        GROUP BY c.id ORDER BY c.position`,
//       [projectId]
//     );

//     // By member
//     const [byMember] = await db.query(
//       `SELECT u.id, u.name, u.role system_role, pm.project_role,
//          COUNT(pt.id) total_tasks,
//          SUM(pt.completed_at IS NOT NULL) completed_tasks
//        FROM project_members pm
//        JOIN users u ON u.id=pm.user_id
//        LEFT JOIN project_tasks pt ON pt.assignee_id=pm.user_id AND pt.project_id=? AND pt.is_archived=0
//        WHERE pm.project_id=?
//        GROUP BY pm.user_id ORDER BY total_tasks DESC`,
//       [projectId, projectId]
//     );

//     // By priority
//     const [byPriority] = await db.query(
//       `SELECT priority, COUNT(*) cnt
//        FROM project_tasks WHERE project_id=? AND is_archived=0
//        GROUP BY priority`,
//       [projectId]
//     );

//     res.json({ totals, by_column: byColumn, by_member: byMember, by_priority: byPriority });
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };


// /* ══════════════════════════════════════════════════════════════════
//    MY TASKS (lintas project)
// ══════════════════════════════════════════════════════════════════ */

// /** GET /api/projects/my-tasks — semua task yang di-assign ke user ini */
// exports.myTasks = async (req, res) => {
//   try {
//     const { id: uid } = req.user;
//     const { priority, due_today } = req.query;

//     let where = 'WHERE pt.assignee_id=? AND pt.is_archived=0 AND pt.completed_at IS NULL';
//     const params = [uid];

//     if (priority)  { where += ' AND pt.priority=?'; params.push(priority); }
//     if (due_today === '1') {
//       where += ' AND DATE(pt.due_date)=CURDATE()';
//     }

//     const [tasks] = await db.query(
//       `SELECT pt.*,
//          p.name  project_name, p.color project_color,
//          c.name  column_name,
//          u_r.name reporter_name
//        FROM project_tasks pt
//        JOIN projects        p   ON p.id = pt.project_id
//        JOIN project_columns c   ON c.id = pt.column_id
//        LEFT JOIN users      u_r ON u_r.id = pt.reporter_id
//        ${where}
//        ORDER BY
//          FIELD(pt.priority,'critical','high','medium','low'),
//          pt.due_date ASC,
//          pt.created_at ASC`,
//       params
//     );

//     res.json(tasks);
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };




const db   = require('../config/db');
const path = require('path');
const fs   = require('fs');
const https = require('https');
const ExcelJS = require('exceljs');

/* ─── Konstanta warna priority ─────────────────────────────────── */
const PRIORITY_COLORS = {
  critical: '#FF3B30',
  high:     '#FF9500',
  medium:   '#FFCC00',
  low:      '#34C759',
};

/* ── Helpers ────────────────────────────────────────────────────── */

async function getMembership(projectId, userId) {
  const [[row]] = await db.query(
    'SELECT * FROM project_members WHERE project_id=? AND user_id=?',
    [projectId, userId]
  );
  return row || null;
}

async function assertAccess(projectId, userId, systemRole, minProjRole = null) {
  if (systemRole === 'admin') return true;
  const m = await getMembership(projectId, userId);
  if (!m) return false;
  if (!minProjRole) return true;
  const hierarchy = { viewer: 0, member: 1, manager: 2 };
  return hierarchy[m.project_role] >= hierarchy[minProjRole];
}

async function logActivity(projectId, userId, action, detail = null, taskId = null) {
  try {
    await db.query(
      'INSERT INTO project_activity (project_id, task_id, user_id, action, detail) VALUES (?,?,?,?,?)',
      [projectId, taskId || null, userId, action, detail ? JSON.stringify(detail) : null]
    );
  } catch {}
}

const DEFAULT_COLUMNS = [
  { name: 'Todo',        color: '#8E8E93', position: 0 },
  { name: 'In Progress', color: '#007AFF', position: 1 },
  { name: 'Review',      color: '#FF9500', position: 2 },
  { name: 'Done',        color: '#34C759', position: 3 },
];

async function createDefaultColumns(projectId) {
  const values = DEFAULT_COLUMNS.map(c => [projectId, c.name, c.color, c.position]);
  await db.query(
    'INSERT INTO project_columns (project_id, name, color, position) VALUES ?',
    [values]
  );
}

function enrichPriority(obj) {
  if (obj && obj.priority) {
    obj.priority_color = PRIORITY_COLORS[obj.priority] || '#8E8E93';
  }
  return obj;
}

function attachmentUrl(filename) {
  if (!filename) return null;
  return `/uploads/project/${filename}`;
}

function isImage(filename) {
  if (!filename) return false;
  return ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    .includes(path.extname(filename).toLowerCase());
}

/**
 * Hitung deviasi hari antara rencana dan aktual.
 * Positif = terlambat, negatif = lebih cepat.
 */
function calcDeviation(plan, actual) {
  if (!plan || !actual) return null;
  const p = new Date(plan);
  const a = new Date(actual);
  const diff = Math.round((a - p) / (1000 * 60 * 60 * 24));
  return diff;
}

/* ══════════════════════════════════════════════════════════════════
   PROJECTS
══════════════════════════════════════════════════════════════════ */

exports.listProjects = async (req, res) => {
  try {
    const { id: uid, role } = req.user;
    const { status, q, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let where = '';
    const params = [];

    if (role === 'admin') {
      where = 'WHERE 1=1';
    } else {
      where = 'WHERE pm.user_id=?';
      params.push(uid);
    }

    if (status) { where += ' AND p.status=?'; params.push(status); }
    if (q)      { where += ' AND p.name LIKE ?'; params.push(`%${q}%`); }

    const joinClause = role !== 'admin'
      ? 'JOIN project_members pm ON pm.project_id=p.id'
      : 'LEFT JOIN project_members pm ON pm.project_id=p.id AND pm.user_id=' + uid;

    const baseQuery = `
      SELECT DISTINCT
        p.*,
        u.name owner_name,
        COUNT(DISTINCT pt.id)  AS task_count,
        COUNT(DISTINCT pm2.id) AS member_count,
        pm.project_role AS my_role
      FROM projects p
      ${joinClause}
      LEFT JOIN users u             ON u.id = p.owner_id
      LEFT JOIN project_tasks pt    ON pt.project_id = p.id AND pt.is_archived = 0
      LEFT JOIN project_members pm2 ON pm2.project_id = p.id
      ${where}
      GROUP BY p.id, pm.project_role
      ORDER BY p.updated_at DESC
      LIMIT ? OFFSET ?
    `;

    const countQuery = `
      SELECT COUNT(DISTINCT p.id) total
      FROM projects p
      ${joinClause}
      ${where}
    `;

    const [rows]        = await db.query(baseQuery,  [...params, +limit, +offset]);
    const [[{ total }]] = await db.query(countQuery, params);

    rows.forEach(enrichPriority);

    res.json({ rows, total: +total, page: +page, pages: Math.ceil(total / limit) });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.getProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+id, uid, role);
    if (!ok) return res.status(403).json({ message: 'Anda bukan anggota project ini' });

    const [[project]] = await db.query(
      `SELECT p.*, u.name owner_name FROM projects p LEFT JOIN users u ON u.id=p.owner_id WHERE p.id=?`,
      [id]
    );
    if (!project) return res.status(404).json({ message: 'Project tidak ditemukan' });

    enrichPriority(project);

    const [columns] = await db.query(
      'SELECT * FROM project_columns WHERE project_id=? ORDER BY position', [id]
    );

    const [members] = await db.query(
      `SELECT pm.*, u.name, u.nip, u.email, u.no_wa, u.role system_role
       FROM project_members pm JOIN users u ON u.id=pm.user_id
       WHERE pm.project_id=? ORDER BY pm.project_role, u.name`, [id]
    );

    const [labels] = await db.query(
      'SELECT * FROM project_labels WHERE project_id=?', [id]
    );

    const me = members.find(m => m.user_id === uid);
    project.my_role = role === 'admin' ? 'manager' : (me?.project_role || 'viewer');

    res.json({ ...project, columns, members, labels });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.createProject = async (req, res) => {
  try {
    const { id: uid } = req.user;
    const {
      name, description, status = 'active', priority = 'medium',
      color = '#007AFF', icon = 'folder', start_date, due_date,
    } = req.body;

    if (!name?.trim()) return res.status(400).json({ message: 'Nama project wajib diisi' });

    const [r] = await db.query(
      `INSERT INTO projects (name,description,status,priority,color,icon,start_date,due_date,owner_id)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [name.trim(), description||null, status, priority, color, icon, start_date||null, due_date||null, uid]
    );
    const projectId = r.insertId;

    await db.query(
      'INSERT INTO project_members (project_id,user_id,project_role) VALUES (?,?,?)',
      [projectId, uid, 'manager']
    );

    await createDefaultColumns(projectId);

    await db.query(
      'INSERT INTO project_labels (project_id,name,color) VALUES ?',
      [[ [projectId,'Bug','#FF3B30'], [projectId,'Feature','#007AFF'],
         [projectId,'Design','#AF52DE'], [projectId,'Docs','#34C759'] ]]
    );

    await logActivity(projectId, uid, 'project_created', { name });
    res.status(201).json({ message: 'Project berhasil dibuat', id: projectId });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+id, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

    const { name, description, status, priority, color, icon, start_date, due_date } = req.body;

    await db.query(
      `UPDATE projects SET
        name=COALESCE(?,name), description=COALESCE(?,description),
        status=COALESCE(?,status), priority=COALESCE(?,priority),
        color=COALESCE(?,color), icon=COALESCE(?,icon),
        start_date=COALESCE(?,start_date), due_date=COALESCE(?,due_date),
        updated_at=NOW()
       WHERE id=?`,
      [name||null,description||null,status||null,priority||null,
       color||null,icon||null,start_date||null,due_date||null, id]
    );

    await logActivity(+id, uid, 'project_updated', { fields: Object.keys(req.body) });
    res.json({ message: 'Project diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM projects WHERE id=?', [id]);
    res.json({ message: 'Project dihapus' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   MEMBERS
══════════════════════════════════════════════════════════════════ */

exports.addMember = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;
    const { user_id, project_role = 'member' } = req.body;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });
    if (!user_id) return res.status(400).json({ message: 'user_id wajib diisi' });

    const [[user]] = await db.query('SELECT id,name FROM users WHERE id=?', [user_id]);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

    await db.query(
      `INSERT INTO project_members (project_id,user_id,project_role) VALUES (?,?,?)
       ON DUPLICATE KEY UPDATE project_role=VALUES(project_role)`,
      [projectId, user_id, project_role]
    );

    await logActivity(+projectId, uid, 'member_added', { user_id, user_name: user.name, project_role });
    res.status(201).json({ message: `${user.name} ditambahkan sebagai ${project_role}` });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.updateMemberRole = async (req, res) => {
  try {
    const { id: projectId, userId } = req.params;
    const { id: uid, role } = req.user;
    const { project_role } = req.body;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

    await db.query(
      'UPDATE project_members SET project_role=? WHERE project_id=? AND user_id=?',
      [project_role, projectId, userId]
    );

    await logActivity(+projectId, uid, 'member_role_updated', { user_id: +userId, project_role });
    res.json({ message: 'Role member diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.removeMember = async (req, res) => {
  try {
    const { id: projectId, userId } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

    await db.query(
      'DELETE FROM project_members WHERE project_id=? AND user_id=?',
      [projectId, userId]
    );

    await logActivity(+projectId, uid, 'member_removed', { user_id: +userId });
    res.json({ message: 'Member dikeluarkan dari project' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   KANBAN BOARD
   — Sertakan kolom timeline + evidence + condition_note
══════════════════════════════════════════════════════════════════ */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// exports.getBoard = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;

//     const ok = await assertAccess(+projectId, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Access denied' });

//     const [columns] = await db.query(
//       'SELECT * FROM project_columns WHERE project_id=? ORDER BY position', [projectId]
//     );

//     const [tasks] = await db.query(
//       `SELECT
//          pt.id, pt.project_id, pt.column_id,
//          pt.title, pt.description, pt.priority,
//          pt.assignee_id, pt.reporter_id,
//          pt.due_date,
//          pt.plan_start, pt.plan_end,
//          pt.actual_start, pt.actual_end,
//          pt.estimated_h, pt.actual_h,
//          pt.position, pt.cover_color, pt.attachment,
//          pt.is_archived, pt.completed_at,
//          pt.evidence_before, pt.evidence_after,
//          pt.condition_note,
//          pt.created_at, pt.updated_at,
//          u_a.name  assignee_name, u_a.nip assignee_nip,
//          u_r.name  reporter_name,
//          GROUP_CONCAT(pl.id   ORDER BY pl.name SEPARATOR ',') label_ids,
//          GROUP_CONCAT(pl.name ORDER BY pl.name SEPARATOR ',') label_names,
//          GROUP_CONCAT(pl.color ORDER BY pl.name SEPARATOR ',') label_colors
//        FROM project_tasks pt
//        LEFT JOIN users u_a               ON u_a.id = pt.assignee_id
//        LEFT JOIN users u_r               ON u_r.id = pt.reporter_id
//        LEFT JOIN project_task_labels ptl ON ptl.task_id = pt.id
//        LEFT JOIN project_labels pl       ON pl.id = ptl.label_id
//        WHERE pt.project_id=? AND pt.is_archived=0
//        GROUP BY pt.id
//        ORDER BY pt.column_id, pt.position`,
//       [projectId]
//     );

//     const tasksByCol = {};
//     for (const col of columns) tasksByCol[col.id] = [];

//     for (const t of tasks) {
//       if (!tasksByCol[t.column_id]) continue;

//       t.labels = t.label_ids
//         ? t.label_ids.split(',').map((lid, i) => ({
//             id:    +lid,
//             name:  t.label_names.split(',')[i],
//             color: t.label_colors.split(',')[i],
//           }))
//         : [];
//       delete t.label_ids; delete t.label_names; delete t.label_colors;

//       enrichPriority(t);
//       t.attachment_url      = attachmentUrl(t.attachment);
//       t.attachment_is_image = isImage(t.attachment);

//       // Tambahkan deviasi hari
//       t.deviation_start = calcDeviation(t.plan_start, t.actual_start);
//       t.deviation_end   = calcDeviation(t.plan_end,   t.actual_end);

//       tasksByCol[t.column_id].push(t);
//     }

//     res.json(columns.map(col => ({ ...col, tasks: tasksByCol[col.id] || [] })));
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };
exports.getBoard = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;

    console.log(`🔍 getBoard called - projectId: ${projectId}, userId: ${uid}, role: ${role}`);

    const ok = await assertAccess(+projectId, uid, role);
    if (!ok) return res.status(403).json({ message: 'Access denied' });

    // Step 1: Get columns
    const [columns] = await db.query(
      'SELECT * FROM project_columns WHERE project_id=? ORDER BY position', [projectId]
    );
    console.log(`📊 Columns found: ${columns.length}`);

    // Step 2: Build dynamic SELECT based on existing columns
    // Cek dulu kolom apa yang ada
    const [tableInfo] = await db.query('SHOW COLUMNS FROM project_tasks');
    const existingColumns = tableInfo.map(c => c.Field);
    
    const hasPlanStart = existingColumns.includes('plan_start');
    const hasPlanEnd = existingColumns.includes('plan_end');
    const hasActualStart = existingColumns.includes('actual_start');
    const hasActualEnd = existingColumns.includes('actual_end');
    const hasEvidenceBefore = existingColumns.includes('evidence_before');
    const hasEvidenceAfter = existingColumns.includes('evidence_after');
    const hasConditionNote = existingColumns.includes('condition_note');

    console.log('📋 Available columns:', {
      plan_start: hasPlanStart,
      plan_end: hasPlanEnd,
      actual_start: hasActualStart,
      actual_end: hasActualEnd,
      evidence_before: hasEvidenceBefore,
      evidence_after: hasEvidenceAfter,
      condition_note: hasConditionNote
    });

    // Build SELECT fields
    const selectFields = [
      'pt.id', 'pt.project_id', 'pt.column_id',
      'pt.title', 'pt.description', 'pt.priority',
      'pt.assignee_id', 'pt.reporter_id',
      'pt.due_date',
      hasPlanStart ? 'pt.plan_start' : 'NULL as plan_start',
      hasPlanEnd ? 'pt.plan_end' : 'NULL as plan_end',
      hasActualStart ? 'pt.actual_start' : 'NULL as actual_start',
      hasActualEnd ? 'pt.actual_end' : 'NULL as actual_end',
      'pt.estimated_h', 'pt.actual_h',
      'pt.position', 'pt.cover_color', 'pt.attachment',
      'pt.is_archived', 'pt.completed_at',
      hasEvidenceBefore ? 'pt.evidence_before' : 'NULL as evidence_before',
      hasEvidenceAfter ? 'pt.evidence_after' : 'NULL as evidence_after',
      hasConditionNote ? 'pt.condition_note' : 'NULL as condition_note',
      'pt.created_at', 'pt.updated_at',
      'u_a.name assignee_name', 'u_a.nip assignee_nip',
      'u_r.name reporter_name',
    ];

    // Step 3: Get tasks with safe query
    const [tasks] = await db.query(
      `SELECT ${selectFields.join(',')},
         GROUP_CONCAT(pl.id   ORDER BY pl.name SEPARATOR ',') label_ids,
         GROUP_CONCAT(pl.name ORDER BY pl.name SEPARATOR ',') label_names,
         GROUP_CONCAT(pl.color ORDER BY pl.name SEPARATOR ',') label_colors
       FROM project_tasks pt
       LEFT JOIN users u_a               ON u_a.id = pt.assignee_id
       LEFT JOIN users u_r               ON u_r.id = pt.reporter_id
       LEFT JOIN project_task_labels ptl ON ptl.task_id = pt.id
       LEFT JOIN project_labels pl       ON pl.id = ptl.label_id
       WHERE pt.project_id=? AND pt.is_archived=0
       GROUP BY pt.id
       ORDER BY pt.column_id, pt.position`,
      [projectId]
    );

    console.log(`📝 Tasks found: ${tasks.length}`);

    // Step 4: Process tasks
    const tasksByCol = {};
    for (const col of columns) {
      tasksByCol[col.id] = [];
    }

    for (const t of tasks) {
      if (!tasksByCol[t.column_id]) continue;

      t.labels = t.label_ids
        ? t.label_ids.split(',').map((lid, i) => ({
            id:    +lid,
            name:  t.label_names.split(',')[i],
            color: t.label_colors.split(',')[i],
          }))
        : [];
      
      delete t.label_ids; 
      delete t.label_names; 
      delete t.label_colors;

      enrichPriority(t);
      t.attachment_url      = attachmentUrl(t.attachment);
      t.attachment_is_image = isImage(t.attachment);

      // Safe deviation calculation
      t.deviation_start = t.plan_start && t.actual_start 
        ? calcDeviation(t.plan_start, t.actual_start) 
        : null;
      t.deviation_end = t.plan_end && t.actual_end 
        ? calcDeviation(t.plan_end, t.actual_end) 
        : null;

      tasksByCol[t.column_id].push(t);
    }

    const result = columns.map(col => ({ 
      ...col, 
      tasks: tasksByCol[col.id] || [] 
    }));

    console.log(`✅ Board data ready - ${columns.length} columns`);
    res.json(result);

  } catch (e) {
    console.error('❌ getBoard Error:', e);
    console.error('Stack:', e.stack);
    
    // Kirim error detail untuk debugging
    res.status(500).json({ 
      message: 'Server error', 
      error: e.message,
      code: e.code,
      sql: e.sql,
      // Hanya kirim stack di development
      ...(process.env.NODE_ENV !== 'production' && { stack: e.stack })
    });
  }
};

exports.addColumn = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;
    const { name, color = '#8E8E93', task_limit } = req.body;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });
    if (!name?.trim()) return res.status(400).json({ message: 'Nama kolom wajib' });

    const [[{ maxPos }]] = await db.query(
      'SELECT COALESCE(MAX(position),0) maxPos FROM project_columns WHERE project_id=?', [projectId]
    );

    const [r] = await db.query(
      'INSERT INTO project_columns (project_id,name,color,position,task_limit) VALUES (?,?,?,?,?)',
      [projectId, name.trim(), color, +maxPos+1, task_limit||null]
    );

    await logActivity(+projectId, uid, 'column_added', { name: name.trim() });
    res.status(201).json({ message: 'Kolom ditambahkan', id: r.insertId });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.updateColumn = async (req, res) => {
  try {
    const { id: projectId, colId } = req.params;
    const { id: uid, role } = req.user;
    const { name, color, position, task_limit } = req.body;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

    await db.query(
      `UPDATE project_columns
       SET name=COALESCE(?,name), color=COALESCE(?,color),
           position=COALESCE(?,position), task_limit=COALESCE(?,task_limit)
       WHERE id=? AND project_id=?`,
      [name||null, color||null, position??null, task_limit??null, colId, projectId]
    );

    res.json({ message: 'Kolom diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.deleteColumn = async (req, res) => {
  try {
    const { id: projectId, colId } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

    const [[{ cnt }]] = await db.query(
      'SELECT COUNT(*) cnt FROM project_tasks WHERE column_id=? AND is_archived=0', [colId]
    );
    if (cnt > 0) return res.status(400).json({ message: 'Pindahkan atau hapus semua task di kolom ini dulu' });

    await db.query('DELETE FROM project_columns WHERE id=? AND project_id=?', [colId, projectId]);
    res.json({ message: 'Kolom dihapus' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   TASKS
   — Tambah: plan_start, plan_end, actual_start, actual_end,
             evidence_before, evidence_after, condition_note
══════════════════════════════════════════════════════════════════ */

exports.listTasks = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;
    const { column_id, assignee_id, priority, q, archived = '0' } = req.query;

    const ok = await assertAccess(+projectId, uid, role);
    if (!ok) return res.status(403).json({ message: 'Access denied' });

    let where = 'WHERE pt.project_id=? AND pt.is_archived=?';
    const params = [projectId, archived === '1' ? 1 : 0];

    if (column_id)   { where += ' AND pt.column_id=?';   params.push(column_id); }
    if (assignee_id) { where += ' AND pt.assignee_id=?'; params.push(assignee_id); }
    if (priority)    { where += ' AND pt.priority=?';    params.push(priority); }
    if (q)           { where += ' AND pt.title LIKE ?';  params.push(`%${q}%`); }

    const [tasks] = await db.query(
      `SELECT pt.*, c.name column_name, c.color column_color,
         u_a.name assignee_name, u_r.name reporter_name
       FROM project_tasks pt
       JOIN project_columns c   ON c.id = pt.column_id
       LEFT JOIN users u_a      ON u_a.id = pt.assignee_id
       LEFT JOIN users u_r      ON u_r.id = pt.reporter_id
       ${where}
       ORDER BY pt.column_id, pt.position`,
      params
    );

    tasks.forEach(t => {
      enrichPriority(t);
      t.attachment_url      = attachmentUrl(t.attachment);
      t.attachment_is_image = isImage(t.attachment);
      t.deviation_start     = calcDeviation(t.plan_start, t.actual_start);
      t.deviation_end       = calcDeviation(t.plan_end,   t.actual_end);
    });

    res.json(tasks);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/** GET /api/projects/:id/tasks/:taskId — detail task + evidence + timeline */
exports.getTask = async (req, res) => {
  try {
    const { id: projectId, taskId } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+projectId, uid, role);
    if (!ok) return res.status(403).json({ message: 'Access denied' });

    const [[task]] = await db.query(
      `SELECT pt.*,
         c.name column_name, c.color column_color,
         u_a.name assignee_name, u_a.nip assignee_nip, u_a.no_wa assignee_wa,
         u_r.name reporter_name
       FROM project_tasks pt
       JOIN project_columns c ON c.id = pt.column_id
       LEFT JOIN users u_a    ON u_a.id = pt.assignee_id
       LEFT JOIN users u_r    ON u_r.id = pt.reporter_id
       WHERE pt.id=? AND pt.project_id=?`,
      [taskId, projectId]
    );
    if (!task) return res.status(404).json({ message: 'Task tidak ditemukan' });

    enrichPriority(task);
    task.attachment_url      = attachmentUrl(task.attachment);
    task.attachment_is_image = isImage(task.attachment);
    task.deviation_start     = calcDeviation(task.plan_start, task.actual_start);
    task.deviation_end       = calcDeviation(task.plan_end,   task.actual_end);

    const [labels] = await db.query(
      `SELECT pl.* FROM project_labels pl
       JOIN project_task_labels ptl ON ptl.label_id=pl.id
       WHERE ptl.task_id=?`, [taskId]
    );

    const [comments] = await db.query(
      `SELECT ptc.*, u.name uname, u.role urole
       FROM project_task_comments ptc JOIN users u ON u.id=ptc.user_id
       WHERE ptc.task_id=? ORDER BY ptc.created_at ASC`, [taskId]
    );

    res.json({ ...task, labels, comments });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/** POST /api/projects/:id/tasks — buat task dengan timeline + evidence */
exports.createTask = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;
    const {
      column_id, title, description, priority = 'medium',
      assignee_id, due_date, estimated_h, cover_color, label_ids,
      // ── Timeline baru ──
      plan_start, plan_end, actual_start, actual_end,
      // ── Evidence base64 ──
      evidence_before, evidence_after,
      // ── Catatan kondisi aktual ──
      condition_note,
    } = req.body;

    const ok = await assertAccess(+projectId, uid, role, 'member');
    if (!ok) return res.status(403).json({ message: 'Viewer tidak bisa membuat task' });

    if (!title?.trim()) return res.status(400).json({ message: 'Judul task wajib diisi' });
    if (!column_id)     return res.status(400).json({ message: 'column_id wajib diisi' });

    const [[col]] = await db.query(
      'SELECT id FROM project_columns WHERE id=? AND project_id=?', [column_id, projectId]
    );
    if (!col) return res.status(400).json({ message: 'Kolom tidak valid' });

    const [[{ maxPos }]] = await db.query(
      'SELECT COALESCE(MAX(position),0) maxPos FROM project_tasks WHERE column_id=? AND is_archived=0',
      [column_id]
    );

    if (assignee_id) {
      const [[mem]] = await db.query(
        'SELECT id FROM project_members WHERE project_id=? AND user_id=?', [projectId, assignee_id]
      );
      if (!mem && role !== 'admin')
        return res.status(400).json({ message: 'Assignee harus anggota project' });
    }

    const attachment = req.file ? req.file.filename : null;

    // Validasi ukuran evidence base64 (max ~5MB → ~6.8MB base64)
    const MAX_EVIDENCE = 7 * 1024 * 1024;
    if (evidence_before && evidence_before.length > MAX_EVIDENCE)
      return res.status(400).json({ message: 'Evidence Before terlalu besar (max 5MB)' });
    if (evidence_after && evidence_after.length > MAX_EVIDENCE)
      return res.status(400).json({ message: 'Evidence After terlalu besar (max 5MB)' });

    const [r] = await db.query(
      `INSERT INTO project_tasks
         (project_id, column_id, title, description, priority,
          assignee_id, reporter_id, due_date, estimated_h, cover_color,
          position, attachment,
          plan_start, plan_end, actual_start, actual_end,
          evidence_before, evidence_after, condition_note)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        projectId, column_id, title.trim(), description||null, priority,
        assignee_id||null, uid, due_date||null, estimated_h||null,
        cover_color||null, +maxPos+1, attachment,
        plan_start||null, plan_end||null,
        actual_start||null, actual_end||null,
        evidence_before||null, evidence_after||null,
        condition_note||null,
      ]
    );
    const taskId = r.insertId;

    const parsedLabels = Array.isArray(label_ids)
      ? label_ids.map(Number)
      : (typeof label_ids === 'string'
          ? label_ids.split(',').filter(Boolean).map(Number)
          : []);

    if (parsedLabels.length) {
      await db.query(
        'INSERT IGNORE INTO project_task_labels (task_id,label_id) VALUES ?',
        [parsedLabels.map(lid => [taskId, lid])]
      );
    }

    await logActivity(+projectId, uid, 'task_created',
      { title: title.trim(), column_id, has_evidence: !!(evidence_before || evidence_after) }, taskId);

    res.status(201).json({
      message: 'Task berhasil dibuat',
      id: taskId,
      attachment_url: attachmentUrl(attachment),
    });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/** PUT /api/projects/:id/tasks/:taskId — update task + timeline + evidence */
exports.updateTask = async (req, res) => {
  try {
    const { id: projectId, taskId } = req.params;
    const { id: uid, role } = req.user;
    const {
      column_id, title, description, priority, assignee_id,
      due_date, estimated_h, actual_h, cover_color,
      is_archived, position, label_ids,
      // ── Timeline baru ──
      plan_start, plan_end, actual_start, actual_end,
      // ── Evidence base64 ──
      evidence_before, evidence_after,
      // ── Catatan kondisi aktual ──
      condition_note,
    } = req.body;

    const m = await getMembership(+projectId, uid);
    const isAdmin   = role === 'admin';
    const isManager = m?.project_role === 'manager';
    const isMember  = m?.project_role === 'member';

    // member biasa: boleh update evidence, condition_note, actual dates
    if (!isAdmin && !isManager && !isMember) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke task ini' });
    }

    if (column_id) {
      const [[col]] = await db.query(
        'SELECT id FROM project_columns WHERE id=? AND project_id=?', [column_id, projectId]
      );
      if (!col) return res.status(400).json({ message: 'Kolom tujuan tidak valid' });
    }

    let completedAt = undefined;
    if (column_id) {
      const [[targetCol]] = await db.query('SELECT name FROM project_columns WHERE id=?', [column_id]);
      completedAt = targetCol?.name?.toLowerCase() === 'done' ? 'NOW()' : null;
    }

    // Handle file upload baru
    let newAttachment = undefined;
    if (req.file) {
      newAttachment = req.file.filename;
      const [[old]] = await db.query('SELECT attachment FROM project_tasks WHERE id=?', [taskId]);
      if (old?.attachment) {
        const oldPath = path.join(__dirname, '../uploads/project', old.attachment);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }

    // Validasi ukuran evidence
    const MAX_EVIDENCE = 7 * 1024 * 1024;
    if (evidence_before !== undefined && evidence_before !== null && evidence_before.length > MAX_EVIDENCE)
      return res.status(400).json({ message: 'Evidence Before terlalu besar (max 5MB)' });
    if (evidence_after !== undefined && evidence_after !== null && evidence_after.length > MAX_EVIDENCE)
      return res.status(400).json({ message: 'Evidence After terlalu besar (max 5MB)' });

    const fields = [];
    const vals   = [];
    const addF   = (f, v) => { if (v !== undefined) { fields.push(`${f}=?`); vals.push(v); } };

    addF('column_id',      column_id);
    addF('title',          title?.trim());
    addF('description',    description);
    addF('priority',       priority);
    addF('assignee_id',    assignee_id);
    addF('due_date',       due_date);
    addF('estimated_h',    estimated_h);
    addF('actual_h',       actual_h);
    addF('cover_color',    cover_color);
    addF('is_archived',    is_archived !== undefined ? +is_archived : undefined);
    addF('position',       position);
    addF('attachment',     newAttachment);
    // ── Timeline ──
    addF('plan_start',     plan_start);
    addF('plan_end',       plan_end);
    addF('actual_start',   actual_start);
    addF('actual_end',     actual_end);
    // ── Evidence ──  (null = hapus, undefined = tidak diubah)
    if (evidence_before !== undefined) { fields.push('evidence_before=?'); vals.push(evidence_before||null); }
    if (evidence_after  !== undefined) { fields.push('evidence_after=?');  vals.push(evidence_after||null);  }
    // ── Catatan ──
    addF('condition_note', condition_note);

    if (completedAt === 'NOW()') fields.push('completed_at=NOW()');
    else if (completedAt === null && column_id) fields.push('completed_at=NULL');

    if (fields.length) {
      fields.push('updated_at=NOW()');
      await db.query(
        `UPDATE project_tasks SET ${fields.join(',')} WHERE id=? AND project_id=?`,
        [...vals, taskId, projectId]
      );
    }

    if (Array.isArray(label_ids)) {
      await db.query('DELETE FROM project_task_labels WHERE task_id=?', [taskId]);
      if (label_ids.length) {
        await db.query(
          'INSERT IGNORE INTO project_task_labels (task_id,label_id) VALUES ?',
          [label_ids.map(lid => [+taskId, lid])]
        );
      }
    }

    await logActivity(+projectId, uid, 'task_updated',
      { updated_fields: Object.keys(req.body), moved_to_column: column_id }, +taskId);

    res.json({
      message: 'Task diperbarui',
      attachment_url: newAttachment ? attachmentUrl(newAttachment) : undefined,
    });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.reorderTasks = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;
    const { tasks } = req.body;

    const ok = await assertAccess(+projectId, uid, role, 'member');
    if (!ok) return res.status(403).json({ message: 'Access denied' });

    if (!Array.isArray(tasks) || !tasks.length)
      return res.status(400).json({ message: 'Array tasks wajib diisi' });

    for (const t of tasks) {
      await db.query(
        'UPDATE project_tasks SET column_id=?,position=?,updated_at=NOW() WHERE id=? AND project_id=?',
        [t.column_id, t.position, t.id, projectId]
      );
    }

    res.json({ message: 'Urutan task diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.deleteTask = async (req, res) => {
  try {
    const { id: projectId, taskId } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

    const [[task]] = await db.query('SELECT attachment FROM project_tasks WHERE id=?', [taskId]);
    if (task?.attachment) {
      const fp = path.join(__dirname, '../uploads/project', task.attachment);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }

    await db.query('DELETE FROM project_tasks WHERE id=? AND project_id=?', [taskId, projectId]);
    await logActivity(+projectId, uid, 'task_deleted', { task_id: +taskId });

    res.json({ message: 'Task dihapus' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   TASK COMMENTS
══════════════════════════════════════════════════════════════════ */

exports.addComment = async (req, res) => {
  try {
    const { id: projectId, taskId } = req.params;
    const { id: uid, role } = req.user;
    const { message } = req.body;

    const ok = await assertAccess(+projectId, uid, role);
    if (!ok) return res.status(403).json({ message: 'Access denied' });
    if (!message?.trim()) return res.status(400).json({ message: 'Komentar kosong' });

    const [r] = await db.query(
      'INSERT INTO project_task_comments (task_id,user_id,message) VALUES (?,?,?)',
      [taskId, uid, message.trim()]
    );

    await logActivity(+projectId, uid, 'comment_added', { task_id: +taskId }, +taskId);
    res.status(201).json({ message: 'Komentar ditambahkan', id: r.insertId });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { id: uid } = req.user;
    const { message } = req.body;

    if (!message?.trim()) return res.status(400).json({ message: 'Komentar kosong' });

    const [[c]] = await db.query('SELECT user_id FROM project_task_comments WHERE id=?', [commentId]);
    if (!c) return res.status(404).json({ message: 'Komentar tidak ditemukan' });
    if (c.user_id !== uid)
      return res.status(403).json({ message: 'Hanya pembuat komentar yang bisa mengedit' });

    await db.query(
      'UPDATE project_task_comments SET message=?,updated_at=NOW() WHERE id=?',
      [message.trim(), commentId]
    );
    res.json({ message: 'Komentar diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.deleteComment = async (req, res) => {
  try {
    const { id: projectId, commentId } = req.params;
    const { id: uid, role } = req.user;

    const [[c]] = await db.query('SELECT user_id FROM project_task_comments WHERE id=?', [commentId]);
    if (!c) return res.status(404).json({ message: 'Komentar tidak ditemukan' });

    const canDelete = c.user_id === uid || role === 'admin'
      || await assertAccess(+projectId, uid, role, 'manager');
    if (!canDelete) return res.status(403).json({ message: 'Tidak bisa menghapus komentar ini' });

    await db.query('DELETE FROM project_task_comments WHERE id=?', [commentId]);
    res.json({ message: 'Komentar dihapus' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   LABELS
══════════════════════════════════════════════════════════════════ */

exports.addLabel = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;
    const { name, color = '#34C759' } = req.body;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });
    if (!name?.trim()) return res.status(400).json({ message: 'Nama label wajib' });

    const [r] = await db.query(
      'INSERT IGNORE INTO project_labels (project_id,name,color) VALUES (?,?,?)',
      [projectId, name.trim(), color]
    );
    res.status(201).json({ message: 'Label ditambahkan', id: r.insertId });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.updateLabel = async (req, res) => {
  try {
    const { id: projectId, labelId } = req.params;
    const { id: uid, role } = req.user;
    const { name, color } = req.body;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

    await db.query(
      'UPDATE project_labels SET name=COALESCE(?,name),color=COALESCE(?,color) WHERE id=? AND project_id=?',
      [name||null, color||null, labelId, projectId]
    );
    res.json({ message: 'Label diperbarui' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


exports.deleteLabel = async (req, res) => {
  try {
    const { id: projectId, labelId } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+projectId, uid, role, 'manager');
    if (!ok) return res.status(403).json({ message: 'Butuh role manager atau admin' });

    await db.query('DELETE FROM project_labels WHERE id=? AND project_id=?', [labelId, projectId]);
    res.json({ message: 'Label dihapus' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   ACTIVITY LOG
══════════════════════════════════════════════════════════════════ */

exports.getActivity = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;
    const { page = 1, limit = 30 } = req.query;
    const offset = (page - 1) * limit;

    const ok = await assertAccess(+projectId, uid, role);
    if (!ok) return res.status(403).json({ message: 'Access denied' });

    const [rows] = await db.query(
      `SELECT pa.*, u.name uname, u.role urole, pt.title task_title
       FROM project_activity pa
       JOIN users u ON u.id=pa.user_id
       LEFT JOIN project_tasks pt ON pt.id=pa.task_id
       WHERE pa.project_id=?
       ORDER BY pa.created_at DESC LIMIT ? OFFSET ?`,
      [projectId, +limit, +offset]
    );

    const [[{ total }]] = await db.query(
      'SELECT COUNT(*) total FROM project_activity WHERE project_id=?', [projectId]
    );

    const parsed = rows.map(r => ({
      ...r,
      detail: r.detail ? (() => { try { return JSON.parse(r.detail); } catch { return r.detail; } })() : null,
    }));

    res.json({ rows: parsed, total: +total, page: +page });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   STATS
══════════════════════════════════════════════════════════════════ */

exports.getStats = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+projectId, uid, role);
    if (!ok) return res.status(403).json({ message: 'Access denied' });

    const [[totals]] = await db.query(
      `SELECT
         COUNT(*) total,
         SUM(is_archived=0) active,
         SUM(is_archived=1) archived,
         SUM(is_archived=0 AND priority='critical') critical,
         SUM(is_archived=0 AND priority='high') high_count,
         SUM(completed_at IS NOT NULL AND is_archived=0) completed,
         SUM(due_date < CURDATE() AND is_archived=0 AND completed_at IS NULL) overdue,
         SUM(evidence_before IS NOT NULL AND is_archived=0) has_evidence_before,
         SUM(evidence_after  IS NOT NULL AND is_archived=0) has_evidence_after,
         SUM(actual_start IS NOT NULL AND is_archived=0) has_actual_start,
         SUM(actual_end   IS NOT NULL AND is_archived=0) has_actual_end
       FROM project_tasks WHERE project_id=?`, [projectId]
    );

    const [byColumn] = await db.query(
      `SELECT c.id, c.name, c.color, COUNT(pt.id) task_count
       FROM project_columns c
       LEFT JOIN project_tasks pt ON pt.column_id=c.id AND pt.is_archived=0
       WHERE c.project_id=? GROUP BY c.id ORDER BY c.position`, [projectId]
    );

    const [byMember] = await db.query(
      `SELECT u.id, u.name, u.role system_role, pm.project_role,
         COUNT(pt.id) total_tasks,
         SUM(pt.completed_at IS NOT NULL) completed_tasks
       FROM project_members pm
       JOIN users u ON u.id=pm.user_id
       LEFT JOIN project_tasks pt ON pt.assignee_id=pm.user_id AND pt.project_id=? AND pt.is_archived=0
       WHERE pm.project_id=?
       GROUP BY pm.user_id ORDER BY total_tasks DESC`, [projectId, projectId]
    );

    const [byPriority] = await db.query(
      `SELECT priority, COUNT(*) cnt FROM project_tasks
       WHERE project_id=? AND is_archived=0 GROUP BY priority`, [projectId]
    );

    res.json({
      totals,
      by_column:   byColumn,
      by_member:   byMember,
      by_priority: byPriority.map(p => ({ ...p, color: PRIORITY_COLORS[p.priority] || '#8E8E93' })),
      priority_colors: PRIORITY_COLORS,
    });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   MY TASKS
══════════════════════════════════════════════════════════════════ */

exports.myTasks = async (req, res) => {
  try {
    const { id: uid } = req.user;
    const { priority, due_today } = req.query;

    let where = 'WHERE pt.assignee_id=? AND pt.is_archived=0 AND pt.completed_at IS NULL';
    const params = [uid];

    if (priority)          { where += ' AND pt.priority=?'; params.push(priority); }
    if (due_today === '1') where += ' AND DATE(pt.due_date)=CURDATE()';

    const [tasks] = await db.query(
      `SELECT pt.*, p.name project_name, p.color project_color,
         c.name column_name, u_r.name reporter_name
       FROM project_tasks pt
       JOIN projects p         ON p.id = pt.project_id
       JOIN project_columns c  ON c.id = pt.column_id
       LEFT JOIN users u_r     ON u_r.id = pt.reporter_id
       ${where}
       ORDER BY FIELD(pt.priority,'critical','high','medium','low'),
         pt.due_date ASC, pt.created_at ASC`,
      params
    );

    tasks.forEach(t => {
      enrichPriority(t);
      t.attachment_url      = attachmentUrl(t.attachment);
      t.attachment_is_image = isImage(t.attachment);
      t.deviation_start     = calcDeviation(t.plan_start, t.actual_start);
      t.deviation_end       = calcDeviation(t.plan_end,   t.actual_end);
    });

    res.json(tasks);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   GANTT DATA
   — Sertakan plan_start/plan_end, actual_start/actual_end,
     evidence_before, evidence_after, condition_note, deviation
══════════════════════════════════════════════════════════════════ */

exports.getGantt = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;

    const ok = await assertAccess(+projectId, uid, role);
    if (!ok) return res.status(403).json({ message: 'Access denied' });

    const [tasks] = await db.query(
      `SELECT
         pt.id, pt.title, pt.description, pt.priority,
         pt.due_date,
         pt.plan_start, pt.plan_end,
         pt.actual_start, pt.actual_end,
         pt.completed_at, pt.estimated_h, pt.actual_h,
         pt.is_archived, pt.attachment, pt.cover_color,
         pt.evidence_before, pt.evidence_after, pt.condition_note,
         pt.column_id, pt.assignee_id, pt.reporter_id,
         pt.created_at, pt.updated_at,
         c.name column_name, c.color column_color,
         u_a.name assignee_name,
         u_r.name reporter_name,
         GROUP_CONCAT(pl.name  ORDER BY pl.name SEPARATOR ',') label_names,
         GROUP_CONCAT(pl.color ORDER BY pl.name SEPARATOR ',') label_colors
       FROM project_tasks pt
       JOIN project_columns c    ON c.id = pt.column_id
       LEFT JOIN users u_a       ON u_a.id = pt.assignee_id
       LEFT JOIN users u_r       ON u_r.id = pt.reporter_id
       LEFT JOIN project_task_labels ptl ON ptl.task_id = pt.id
       LEFT JOIN project_labels pl  ON pl.id = ptl.label_id
       WHERE pt.project_id=? AND pt.is_archived=0
       GROUP BY pt.id
       ORDER BY COALESCE(pt.plan_start, pt.created_at) ASC`,
      [projectId]
    );

    const ganttTasks = tasks.map(t => ({
      id:                  t.id,
      title:               t.title,
      description:         t.description,
      priority:            t.priority,
      priority_color:      PRIORITY_COLORS[t.priority] || '#8E8E93',
      // Timeline perencanaan
      plan_start:          t.plan_start,
      plan_end:            t.plan_end,
      // Timeline aktual
      actual_start:        t.actual_start,
      actual_end:          t.actual_end,
      // Legacy / due date
      due_date:            t.due_date,
      completed_at:        t.completed_at,
      // Deviasi (hari)
      deviation_start:     calcDeviation(t.plan_start,  t.actual_start),
      deviation_end:       calcDeviation(t.plan_end,    t.actual_end),
      // Kolom & metadata
      column_name:         t.column_name,
      column_color:        t.column_color,
      assignee_name:       t.assignee_name,
      reporter_name:       t.reporter_name,
      estimated_h:         t.estimated_h,
      actual_h:            t.actual_h,
      cover_color:         t.cover_color,
      // Evidence (base64)
      evidence_before:     t.evidence_before || null,
      evidence_after:      t.evidence_after  || null,
      // Catatan kondisi aktual
      condition_note:      t.condition_note  || null,
      // Attachment file
      attachment:          t.attachment,
      attachment_url:      attachmentUrl(t.attachment),
      attachment_is_image: isImage(t.attachment),
      // Labels
      labels: t.label_names
        ? t.label_names.split(',').map((n, i) => ({
            name:  n,
            color: (t.label_colors || '').split(',')[i] || '#8E8E93',
          }))
        : [],
    }));

    res.json(ganttTasks);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
};


/* ══════════════════════════════════════════════════════════════════
   EXPORT PROJECT
══════════════════════════════════════════════════════════════════ */

// exports.exportProject = async (req, res) => {
//   try {
//     const { id: projectId } = req.params;
//     const { id: uid, role } = req.user;
//     const { format = 'json' } = req.query;

//     const ok = await assertAccess(+projectId, uid, role);
//     if (!ok) return res.status(403).json({ message: 'Access denied' });

//     const [[project]] = await db.query(
//       `SELECT p.*, u.name owner_name FROM projects p
//        LEFT JOIN users u ON u.id=p.owner_id WHERE p.id=?`, [projectId]
//     );
//     if (!project) return res.status(404).json({ message: 'Project tidak ditemukan' });

//     enrichPriority(project);

//     const [members] = await db.query(
//       `SELECT pm.project_role, u.id, u.name, u.nip, u.email
//        FROM project_members pm JOIN users u ON u.id=pm.user_id
//        WHERE pm.project_id=?`, [projectId]
//     );

//     const [tasks] = await db.query(
//       `SELECT pt.*, c.name column_name, u_a.name assignee_name, u_r.name reporter_name
//        FROM project_tasks pt
//        JOIN project_columns c ON c.id=pt.column_id
//        LEFT JOIN users u_a    ON u_a.id=pt.assignee_id
//        LEFT JOIN users u_r    ON u_r.id=pt.reporter_id
//        WHERE pt.project_id=? ORDER BY pt.column_id, pt.position`, [projectId]
//     );

//     tasks.forEach(t => {
//       enrichPriority(t);
//       t.attachment_url      = attachmentUrl(t.attachment);
//       t.attachment_is_image = isImage(t.attachment);
//       t.deviation_start     = calcDeviation(t.plan_start, t.actual_start);
//       t.deviation_end       = calcDeviation(t.plan_end,   t.actual_end);
//     });

//     const exportData = {
//       exported_at:     new Date().toISOString(),
//       project,
//       members,
//       tasks,
//       priority_legend: PRIORITY_COLORS,
//     };

//     res.setHeader('Content-Type', 'application/json');
//     res.setHeader('Content-Disposition',
//       `attachment; filename="project_${projectId}_${Date.now()}.json"`);
//     return res.json(exportData);
//   } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
// };

exports.exportProject = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const { id: uid, role } = req.user;
    const { format = 'xlsx' } = req.query;

    const ok = await assertAccess(+projectId, uid, role);
    if (!ok) return res.status(403).json({ message: 'Access denied' });

    const [[project]] = await db.query(
      `SELECT p.*, u.name owner_name FROM projects p
       LEFT JOIN users u ON u.id=p.owner_id WHERE p.id=?`, [projectId]
    );
    if (!project) return res.status(404).json({ message: 'Project tidak ditemukan' });

    const [members] = await db.query(
      `SELECT pm.project_role, u.id, u.name, u.nip, u.email
       FROM project_members pm JOIN users u ON u.id=pm.user_id
       WHERE pm.project_id=?`, [projectId]
    );

    // Ambil semua tasks dengan kolom lengkap
    const [tasks] = await db.query(
      `SELECT pt.*, c.name column_name, c.color column_color,
         u_a.name assignee_name, u_r.name reporter_name
       FROM project_tasks pt
       JOIN project_columns c ON c.id = pt.column_id
       LEFT JOIN users u_a    ON u_a.id = pt.assignee_id
       LEFT JOIN users u_r    ON u_r.id = pt.reporter_id
       WHERE pt.project_id=? 
       ORDER BY pt.column_id, pt.position`, [projectId]
    );

    // Get labels untuk setiap task
    const [taskLabels] = await db.query(
      `SELECT ptl.task_id, pl.name, pl.color
       FROM project_task_labels ptl
       JOIN project_labels pl ON pl.id = ptl.label_id
       JOIN project_tasks pt ON pt.id = ptl.task_id
       WHERE pt.project_id = ?`, [projectId]
    );

    // Group labels by task_id
    const labelsByTask = {};
    for (const tl of taskLabels) {
      if (!labelsByTask[tl.task_id]) labelsByTask[tl.task_id] = [];
      labelsByTask[tl.task_id].push({ name: tl.name, color: tl.color });
    }

    // Get comments count per task
    const [commentCounts] = await db.query(
      `SELECT ptc.task_id, COUNT(*) as count
       FROM project_task_comments ptc
       JOIN project_tasks pt ON pt.id = ptc.task_id
       WHERE pt.project_id = ?
       GROUP BY ptc.task_id`, [projectId]
    );
    
    const commentsByTask = {};
    for (const cc of commentCounts) {
      commentsByTask[cc.task_id] = cc.count;
    }

    /* ══════════════════════════════════════════════════════════════
       EXPORT EXCEL (.xlsx)
    ═══════════════════════════════════════════════════════════════ */
    if (format === 'xlsx' || format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Project Management System';
      workbook.created = new Date();

      // ══ SHEET 1: PROJECT INFO ══
      const wsInfo = workbook.addWorksheet('Project Info', {
        properties: { tabColor: { argb: project.color?.replace('#', '') || '007AFF' } }
      });

      // Set column widths
      wsInfo.columns = [
        { header: 'Field', key: 'field', width: 20 },
        { header: 'Value', key: 'value', width: 40 },
      ];

      // Title
      wsInfo.mergeCells('A1:B1');
      const titleCell = wsInfo.getCell('A1');
      titleCell.value = `PROJECT: ${project.name}`;
      titleCell.font = { size: 16, bold: true, color: { argb: '1A1A1A' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      wsInfo.getRow(1).height = 35;

      // Subtitle
      wsInfo.mergeCells('A2:B2');
      const subCell = wsInfo.getCell('A2');
      subCell.value = `Export Date: ${new Date().toLocaleString('id-ID')}`;
      subCell.font = { size: 10, italic: true, color: { argb: '888888' } };
      subCell.alignment = { horizontal: 'center' };

      // Empty row
      wsInfo.addRow([]);

      // Project details
      const infoData = [
        ['Project ID', project.id],
        ['Nama Project', project.name],
        ['Deskripsi', project.description || '—'],
        ['Status', project.status],
        ['Prioritas', project.priority],
        ['Owner', project.owner_name],
        ['Tanggal Mulai', project.start_date ? new Date(project.start_date).toLocaleDateString('id-ID') : '—'],
        ['Target Selesai', project.due_date ? new Date(project.due_date).toLocaleDateString('id-ID') : '—'],
        ['Total Tasks', tasks.length],
        ['Tasks Selesai', tasks.filter(t => t.completed_at).length],
        ['Tasks dengan Evidence', tasks.filter(t => t.evidence_before || t.evidence_after).length],
      ];

      infoData.forEach(([field, value], idx) => {
        const row = wsInfo.addRow([field, value]);
        row.getCell(1).font = { bold: true, size: 11 };
        row.getCell(1).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'F5F5F5' }
        };
        row.getCell(2).font = { size: 11 };
        row.height = 24;
      });

      // Members section
      wsInfo.addRow([]);
      wsInfo.addRow(['MEMBERS', '']);
      wsInfo.getRow(wsInfo.rowCount).font = { bold: true, size: 13 };
      wsInfo.getRow(wsInfo.rowCount).height = 28;

      wsInfo.addRow(['Name', 'Email', 'Role System', 'Role Project']);
      const memberHeaderRow = wsInfo.getRow(wsInfo.rowCount);
      memberHeaderRow.font = { bold: true, size: 10 };
      memberHeaderRow.eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E8E8E8' } };
        cell.border = { bottom: { style: 'thin', color: { argb: 'CCCCCC' } } };
      });

      for (const m of members) {
        wsInfo.addRow([m.name, m.email || '—', m.system_role || m.role, m.project_role]);
        wsInfo.getRow(wsInfo.rowCount).font = { size: 10 };
      }

      // Border untuk info section
      wsInfo.eachRow((row, rowNum) => {
        if (rowNum > 3 && rowNum <= infoData.length + 3) {
          row.eachCell(cell => {
            cell.border = {
              bottom: { style: 'thin', color: { argb: 'E0E0E0' } }
            };
          });
        }
      });

      // ══ SHEET 2: TASKS ══
      const wsTasks = workbook.addWorksheet('Tasks', {
        properties: { tabColor: { argb: '34C759' } }
      });

      // Define columns
      wsTasks.columns = [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Task ID', key: 'id', width: 8 },
        { header: 'Judul Task', key: 'title', width: 30 },
        { header: 'Deskripsi', key: 'description', width: 35 },
        { header: 'Kolom', key: 'column_name', width: 15 },
        { header: 'Prioritas', key: 'priority', width: 12 },
        { header: 'Assignee', key: 'assignee_name', width: 20 },
        { header: 'Reporter', key: 'reporter_name', width: 20 },
        { header: 'Labels', key: 'labels', width: 20 },
        { header: 'Rencana Mulai', key: 'plan_start', width: 15 },
        { header: 'Rencana Selesai', key: 'plan_end', width: 15 },
        { header: 'Aktual Mulai', key: 'actual_start', width: 15 },
        { header: 'Aktual Selesai', key: 'actual_end', width: 15 },
        { header: 'Deviasi Mulai (hari)', key: 'deviation_start', width: 18 },
        { header: 'Deviasi Selesai (hari)', key: 'deviation_end', width: 18 },
        { header: 'Estimasi (jam)', key: 'estimated_h', width: 14 },
        { header: 'Aktual (jam)', key: 'actual_h', width: 12 },
        { header: 'Catatan Kondisi', key: 'condition_note', width: 35 },
        { header: 'Evidence Before', key: 'evidence_before', width: 18 },
        { header: 'Evidence After', key: 'evidence_after', width: 18 },
        { header: 'Attachment', key: 'attachment', width: 20 },
        { header: 'Komentar', key: 'comments', width: 10 },
        { header: 'Selesai', key: 'completed', width: 12 },
        { header: 'Dibuat', key: 'created_at', width: 18 },
        { header: 'Diupdate', key: 'updated_at', width: 18 },
      ];

      // Style header
      const headerRow = wsTasks.getRow(1);
      headerRow.font = { bold: true, size: 10, color: { argb: 'FFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '2C3E50' }
      };
      headerRow.height = 30;
      headerRow.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

      // Freeze first row
      wsTasks.views = [
        { state: 'frozen', ySplit: 1 }
      ];

      // Priority colors
      const priorityColors = {
        critical: { argb: 'FF3B30' },
        high:     { argb: 'FF9500' },
        medium:   { argb: 'FFCC00' },
        low:      { argb: '34C759' },
      };

      // Write task data
      let rowIndex = 2;
      let evidenceRowStart = rowIndex;

      for (const t of tasks) {
        const devStart = calcDeviation(t.plan_start, t.actual_start);
        const devEnd   = calcDeviation(t.plan_end,   t.actual_end);
        const labels   = labelsByTask[t.id] || [];
        const labelStr = labels.map(l => l.name).join(', ');

        const rowData = [
          rowIndex - 1,                    // No
          t.id,                            // Task ID
          t.title,                         // Judul
          t.description || '',             // Deskripsi
          t.column_name,                   // Kolom
          t.priority,                      // Prioritas
          t.assignee_name || '—',          // Assignee
          t.reporter_name || '—',          // Reporter
          labelStr,                        // Labels
          t.plan_start ? new Date(t.plan_start).toLocaleDateString('id-ID') : '',
          t.plan_end   ? new Date(t.plan_end).toLocaleDateString('id-ID')   : '',
          t.actual_start ? new Date(t.actual_start).toLocaleDateString('id-ID') : '',
          t.actual_end   ? new Date(t.actual_end).toLocaleDateString('id-ID')   : '',
          devStart !== null ? devStart : '',
          devEnd !== null ? devEnd : '',
          t.estimated_h || '',
          t.actual_h || '',
          t.condition_note || '',
          t.evidence_before ? '✓ Ada' : '—',
          t.evidence_after  ? '✓ Ada' : '—',
          t.attachment || '—',
          commentsByTask[t.id] || 0,
          t.completed_at ? '✓ Selesai' : 'Belum',
          t.created_at ? new Date(t.created_at).toLocaleDateString('id-ID') : '',
          t.updated_at ? new Date(t.updated_at).toLocaleDateString('id-ID') : '',
        ];

        const row = wsTasks.addRow(rowData);
        row.height = 22;
        row.font = { size: 9 };

        // Color priority cell
        const priorityCell = row.getCell(6);
        const priColor = priorityColors[t.priority] || { argb: '888888' };
        priorityCell.font = { 
          bold: true, 
          size: 9, 
          color: priColor
        };

        // Color column cell
        if (t.column_color) {
          const colCell = row.getCell(5);
          colCell.font = { color: { argb: t.column_color.replace('#', '') }, bold: true };
        }

        // Color deviation
        if (devEnd !== null) {
          const devCell = row.getCell(15);
          if (devEnd > 0) {
            devCell.font = { color: { argb: 'FF3B30' }, bold: true };
          } else if (devEnd < 0) {
            devCell.font = { color: { argb: '007AFF' }, bold: true };
          } else {
            devCell.font = { color: { argb: '34C759' }, bold: true };
          }
        }

        // Highlight completed tasks
        if (t.completed_at) {
          row.eachCell(cell => {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'F0FFF0' }
            };
          });
        }

        // Alternating row colors
        if (rowIndex % 2 === 0 && !t.completed_at) {
          row.eachCell(cell => {
            if (!cell.fill || cell.fill.fgColor.argb === 'FFFFFF' || !cell.fill.fgColor.argb) {
              cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FAFAFA' }
              };
            }
          });
        }

        rowIndex++;
      }

      // ══ SHEET 3: EVIDENCE (GAMBAR) ══
      const tasksWithEvidence = tasks.filter(t => t.evidence_before || t.evidence_after);
      
      if (tasksWithEvidence.length > 0) {
        const wsEvidence = workbook.addWorksheet('Evidence', {
          properties: { tabColor: { argb: 'FF9500' } }
        });

        wsEvidence.columns = [
          { header: 'Task ID', key: 'task_id', width: 10 },
          { header: 'Judul Task', key: 'title', width: 30 },
          { header: 'Evidence BEFORE', key: 'before_img', width: 45 },
          { header: 'Evidence AFTER', key: 'after_img', width: 45 },
          { header: 'Catatan Kondisi', key: 'condition', width: 40 },
          { header: 'Rencana Selesai', key: 'plan_end', width: 16 },
          { header: 'Aktual Selesai', key: 'actual_end', width: 16 },
        ];

        // Style header
        const evHeaderRow = wsEvidence.getRow(1);
        evHeaderRow.font = { bold: true, size: 10, color: { argb: 'FFFFFF' } };
        evHeaderRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'E67E22' }
        };
        evHeaderRow.height = 28;
        evHeaderRow.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

        // Freeze header
        wsEvidence.views = [{ state: 'frozen', ySplit: 1 }];

        const tempDir = path.join(__dirname, '../uploads/temp');
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }

        let evRowIdx = 2;

        for (const t of tasksWithEvidence) {
          const rowData = [
            t.id,
            t.title,
            '', // Placeholder untuk gambar before
            '', // Placeholder untuk gambar after
            t.condition_note || '',
            t.plan_end ? new Date(t.plan_end).toLocaleDateString('id-ID') : '',
            t.actual_end ? new Date(t.actual_end).toLocaleDateString('id-ID') : '',
          ];

          const row = wsEvidence.addRow(rowData);
          row.height = 120; // Tinggi row untuk gambar
          row.alignment = { vertical: 'middle', wrapText: true };
          row.font = { size: 9 };

          // Insert gambar BEFORE
          if (t.evidence_before) {
            try {
              const base64Data = t.evidence_before.replace(/^data:image\/\w+;base64,/, '');
              const buffer = Buffer.from(base64Data, 'base64');
              
              // Tentukan ekstensi
              let ext = 'jpg';
              if (t.evidence_before.includes('image/png')) ext = 'png';
              else if (t.evidence_before.includes('image/gif')) ext = 'gif';
              else if (t.evidence_before.includes('image/webp')) ext = 'webp';

              const tempFile = path.join(tempDir, `ev_before_${t.id}_${Date.now()}.${ext}`);
              fs.writeFileSync(tempFile, buffer);

              const imageId = workbook.addImage({
                filename: tempFile,
                extension: ext,
              });

              wsEvidence.addImage(imageId, {
                tl: { col: 2, row: evRowIdx - 1 },
                br: { col: 3, row: evRowIdx },
                editAs: 'oneCell'
              });

              // Cleanup temp file
              setTimeout(() => {
                try { fs.unlinkSync(tempFile); } catch {}
              }, 5000);

            } catch (err) {
              console.error('Error inserting before image:', err.message);
              row.getCell(3).value = '[Error loading image]';
            }
          } else {
            row.getCell(3).value = '—';
            row.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
          }

          // Insert gambar AFTER
          if (t.evidence_after) {
            try {
              const base64Data = t.evidence_after.replace(/^data:image\/\w+;base64,/, '');
              const buffer = Buffer.from(base64Data, 'base64');
              
              let ext = 'jpg';
              if (t.evidence_after.includes('image/png')) ext = 'png';
              else if (t.evidence_after.includes('image/gif')) ext = 'gif';
              else if (t.evidence_after.includes('image/webp')) ext = 'webp';

              const tempFile = path.join(tempDir, `ev_after_${t.id}_${Date.now()}.${ext}`);
              fs.writeFileSync(tempFile, buffer);

              const imageId = workbook.addImage({
                filename: tempFile,
                extension: ext,
              });

              wsEvidence.addImage(imageId, {
                tl: { col: 3, row: evRowIdx - 1 },
                br: { col: 4, row: evRowIdx },
                editAs: 'oneCell'
              });

              setTimeout(() => {
                try { fs.unlinkSync(tempFile); } catch {}
              }, 5000);

            } catch (err) {
              console.error('Error inserting after image:', err.message);
              row.getCell(4).value = '[Error loading image]';
            }
          } else {
            row.getCell(4).value = '—';
            row.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
          }

          // Style untuk teks "—"
          ['D', 'E'].forEach(col => {
            const cell = row.getCell(col);
            if (cell.value === '—') {
              cell.font = { color: { argb: 'CCCCCC' }, size: 9 };
            }
          });

          // Border
          row.eachCell(cell => {
            cell.border = {
              bottom: { style: 'thin', color: { argb: 'E0E0E0' } }
            };
          });

          evRowIdx++;
        }

        // Set column widths lebih lebar untuk gambar
        wsEvidence.getColumn(3).width = 40;
        wsEvidence.getColumn(4).width = 40;
      }

      // ══ SHEET 4: COLUMNS ══
      const [columns] = await db.query(
        'SELECT * FROM project_columns WHERE project_id=? ORDER BY position', [projectId]
      );

      const wsColumns = workbook.addWorksheet('Columns', {
        properties: { tabColor: { argb: '9B59B6' } }
      });

      wsColumns.columns = [
        { header: 'No', key: 'no', width: 8 },
        { header: 'Nama Kolom', key: 'name', width: 25 },
        { header: 'Warna', key: 'color', width: 15 },
        { header: 'Posisi', key: 'position', width: 10 },
        { header: 'Jumlah Task', key: 'task_count', width: 15 },
      ];

      const colHeaderRow = wsColumns.getRow(1);
      colHeaderRow.font = { bold: true, size: 10, color: { argb: 'FFFFFF' } };
      colHeaderRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '9B59B6' } };
      colHeaderRow.height = 25;

      columns.forEach((c, i) => {
        const row = wsColumns.addRow([
          i + 1,
          c.name,
          c.color,
          c.position,
          tasks.filter(t => t.column_id === c.id).length
        ]);
        row.font = { size: 10 };
        row.height = 22;

        // Color indicator
        const colorCell = row.getCell(3);
        if (c.color) {
          colorCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: c.color.replace('#', '') }
          };
          colorCell.font = { color: { argb: 'FFFFFF' }, bold: true, size: 9 };
        }
      });

      // ── WRITE TO RESPONSE ──
      const fileName = `${project.name?.replace(/[^a-zA-Z0-9]/g, '_') || 'project'}_${projectId}.xlsx`;
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);

      await workbook.xlsx.write(res);
      res.end();
      return;
    }

    /* ══════════════════════════════════════════════════════════════
       FALLBACK: JSON EXPORT
    ═══════════════════════════════════════════════════════════════ */
    for (const t of tasks) {
      enrichPriority(t);
      t.attachment_url      = attachmentUrl(t.attachment);
      t.attachment_is_image = isImage(t.attachment);
      t.deviation_start     = calcDeviation(t.plan_start, t.actual_start);
      t.deviation_end       = calcDeviation(t.plan_end,   t.actual_end);
      t.labels              = labelsByTask[t.id] || [];
      t.comment_count       = commentsByTask[t.id] || 0;
    }

    const exportData = {
      exported_at:    new Date().toISOString(),
      export_version: '2.0',
      project,
      members,
      tasks,
      priority_legend: PRIORITY_COLORS,
      note: 'Untuk export Excel dengan gambar, gunakan ?format=xlsx'
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition',
      `attachment; filename="${project.name || 'project'}_${projectId}.json"`);
    return res.json(exportData);

  } catch (e) {
    console.error('Export Error:', e);
    res.status(500).json({ message: 'Server error', error: e.message });
  }
};


/* ══════════════════════════════════════════════════════════════════
   AI ASSISTANT
══════════════════════════════════════════════════════════════════ */

exports.aiChat = async (req, res) => {
  try {
    const { id: uid, role, name: uname } = req.user;
    const { question, project_id } = req.body;

    if (!question?.trim()) return res.status(400).json({ message: 'Pertanyaan kosong' });

    const isAdmin = role === 'admin';

    let ticketRows = [];
    try {
      const tWhere  = isAdmin ? 'WHERE 1=1' : 'WHERE (t.created_by=? OR t.executor_id=?)';
      const tParams = isAdmin ? [] : [uid, uid];
      const [tr] = await db.query(
        `SELECT t.id, t.title, t.category, t.status, t.priority,
           t.description, t.created_at, t.updated_at, t.closed_at,
           u.name requester_name, e.name executor_name,
           (SELECT COUNT(*) FROM ticket_comments tc WHERE tc.ticket_id=t.id) comment_count
         FROM tickets t
         LEFT JOIN users u ON u.id=t.created_by
         LEFT JOIN users e ON e.id=t.executor_id
         ${tWhere}
         ORDER BY t.created_at DESC
         LIMIT ${isAdmin ? 300 : 100}`,
        tParams
      );
      ticketRows = tr;
    } catch {}

    let taskRows = [];
    try {
      let q2 = `
        SELECT pt.id, pt.title, pt.priority, pt.due_date,
               pt.plan_start, pt.plan_end, pt.actual_start, pt.actual_end,
               pt.condition_note, pt.completed_at,
               p.name project_name, c.name column_name,
               u_a.name assignee_name, u_r.name reporter_name
        FROM project_tasks pt
        JOIN projects p        ON p.id=pt.project_id
        JOIN project_columns c ON c.id=pt.column_id
        LEFT JOIN users u_a    ON u_a.id=pt.assignee_id
        LEFT JOIN users u_r    ON u_r.id=pt.reporter_id
      `;
      const qp = [];
      if (!isAdmin) { q2 += ` JOIN project_members pm ON pm.project_id=pt.project_id AND pm.user_id=?`; qp.push(uid); }
      if (project_id) { q2 += ` WHERE pt.project_id=?`; qp.push(project_id); }
      q2 += ` ORDER BY pt.updated_at DESC LIMIT ${isAdmin ? 500 : 100}`;
      const [tr] = await db.query(q2, qp);
      taskRows = tr;
    } catch {}

    let userRows = [];
    if (isAdmin) {
      try {
        const [ur] = await db.query(
          `SELECT id, name, nip, email, role, status FROM users WHERE status='active' ORDER BY name LIMIT 300`
        );
        userRows = ur;
      } catch {}
    }

    const today = new Date().toLocaleDateString('id-ID', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });

    const systemPrompt = [
      `Kamu adalah asisten AI untuk sistem manajemen project internal.`,
      `Tanggal hari ini: ${today}. User: ${uname} (${role}).`,
      `Jawab dalam Bahasa Indonesia, ringkas dan akurat.`,
      `\n=== TICKETS ===\n${JSON.stringify(ticketRows)}`,
      `\n=== TASKS ===\n${JSON.stringify(taskRows)}`,
      userRows.length ? `\n=== USERS ===\n${JSON.stringify(userRows)}` : '',
    ].join('\n');

    const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
    if (!ANTHROPIC_KEY)
      return res.status(503).json({ message: 'AI tidak tersedia (ANTHROPIC_API_KEY belum diset)' });

    const payload = JSON.stringify({
      model:      'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system:     systemPrompt,
      messages:   [{ role: 'user', content: question.trim() }],
    });

    const answer = await new Promise((resolve, reject) => {
      const options = {
        hostname: 'api.anthropic.com',
        path:     '/v1/messages',
        method:   'POST',
        headers: {
          'Content-Type':      'application/json',
          'x-api-key':         ANTHROPIC_KEY,
          'anthropic-version': '2023-06-01',
          'Content-Length':    Buffer.byteLength(payload),
        },
      };
      const r = https.request(options, (res2) => {
        let body = '';
        res2.on('data', c => { body += c; });
        res2.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            if (parsed.error) return reject(new Error(parsed.error.message));
            resolve((parsed.content || []).find(b => b.type === 'text')?.text || '');
          } catch (e) { reject(e); }
        });
      });
      r.on('error', reject);
      r.setTimeout(30000, () => { r.destroy(); reject(new Error('Timeout')); });
      r.write(payload); r.end();
    });

    res.json({ answer, data_summary: { tickets_loaded: ticketRows.length, tasks_loaded: taskRows.length } });
  } catch (e) {
    console.error('[AI Chat]', e);
    res.status(503).json({ message: e.message?.includes('Timeout') ? 'AI timeout' : 'Gagal AI' });
  }
};

exports.PRIORITY_COLORS = PRIORITY_COLORS;