// /**
//  * projectRoutes.js
//  * ────────────────
//  * Semua route untuk modul Project Tasking.
//  * Di-mount di routes/index.js dengan prefix /projects
//  */

// const express  = require('express');
// const router   = express.Router();
// const auth     = require('../middleware/auth');
// const upload   = require('../middleware/upload');
// const ctrl     = require('../controllers/projectsController');

// // ── My Tasks (lintas project) ─────────────────────────────────────
// // Harus SEBELUM /:id agar tidak konflik
// router.get('/my-tasks',                              auth(), ctrl.myTasks);

// // ── Projects CRUD ─────────────────────────────────────────────────
// router.get ('/',                                     auth(), ctrl.listProjects);
// router.post('/',                                     auth('admin'), ctrl.createProject);
// router.get ('/:id',                                  auth(), ctrl.getProject);
// router.put ('/:id',                                  auth(['admin','executor']), ctrl.updateProject);
// router.delete('/:id',                                auth('admin'), ctrl.deleteProject);

// // ── Project Stats ─────────────────────────────────────────────────
// router.get ('/:id/stats',                            auth(), ctrl.getStats);

// // ── Project Activity ──────────────────────────────────────────────
// router.get ('/:id/activity',                         auth(), ctrl.getActivity);

// // ── Members ───────────────────────────────────────────────────────
// router.post  ('/:id/members',                        auth(['admin','executor']), ctrl.addMember);
// router.put   ('/:id/members/:userId',                auth(['admin','executor']), ctrl.updateMemberRole);
// router.delete('/:id/members/:userId',                auth(['admin','executor']), ctrl.removeMember);

// // ── Kanban Board ──────────────────────────────────────────────────
// router.get ('/:id/board',                            auth(), ctrl.getBoard);

// // ── Columns ───────────────────────────────────────────────────────
// router.get ('/:id/columns',                          auth(), ctrl.getBoard);    // alias
// router.post  ('/:id/columns',                        auth(['admin','executor']), ctrl.addColumn);
// router.put   ('/:id/columns/:colId',                 auth(['admin','executor']), ctrl.updateColumn);
// router.delete('/:id/columns/:colId',                 auth(['admin','executor']), ctrl.deleteColumn);

// // ── Tasks ─────────────────────────────────────────────────────────
// router.get   ('/:id/tasks',                          auth(), ctrl.listTasks);
// router.post  ('/:id/tasks',                          auth(), ctrl.createTask);
// router.post  ('/:id/tasks/reorder',                  auth(), ctrl.reorderTasks);
// router.get   ('/:id/tasks/:taskId',                  auth(), ctrl.getTask);
// router.put   ('/:id/tasks/:taskId',                  auth(), ctrl.updateTask);
// router.delete('/:id/tasks/:taskId',                  auth(['admin','executor']), ctrl.deleteTask);

// // ── Task Comments ─────────────────────────────────────────────────
// router.post  ('/:id/tasks/:taskId/comments',         auth(), ctrl.addComment);
// router.put   ('/:id/tasks/:taskId/comments/:cid',    auth(), ctrl.updateComment);
// router.delete('/:id/tasks/:taskId/comments/:cid',    auth(), ctrl.deleteComment);

// // ── Labels ────────────────────────────────────────────────────────
// router.post  ('/:id/labels',                         auth(['admin','executor']), ctrl.addLabel);
// router.put   ('/:id/labels/:labelId',                auth(['admin','executor']), ctrl.updateLabel);
// router.delete('/:id/labels/:labelId',                auth(['admin','executor']), ctrl.deleteLabel);

// module.exports = router;



/**
 * projectRoutes.js
 * ────────────────
 * Semua route untuk modul Project Tasking.
 * Di-mount di routes/index.js dengan prefix /projects
 *
 * FIX: Tambah upload.single('attachment') middleware pada POST & PUT tasks
 *      agar file evidence/attachment bisa diproses oleh multer.
 */


const express  = require('express');
const router   = express.Router();
const path     = require('path');
const fs       = require('fs');
const auth     = require('../middleware/auth');
const upload   = require('../middleware/uploadProject');  // pakai uploadProject
const ctrl     = require('../controllers/projectsController');
 
// ── AI Assistant (Claude) ─────────────────────────────────────────
// Harus sebelum /:id agar tidak konflik
router.post('/ai/chat', auth(), ctrl.aiChat);
 
// ── My Tasks (lintas project) ──────────────────────────────────────
router.get('/my-tasks', auth(), ctrl.myTasks);
 
// ── Projects CRUD ─────────────────────────────────────────────────
router.get ('/',   auth(), ctrl.listProjects);
router.post('/',   auth('admin'), ctrl.createProject);
router.get ('/:id', auth(), ctrl.getProject);
router.put ('/:id', auth(['admin','executor']), ctrl.updateProject);
router.delete('/:id', auth('admin'), ctrl.deleteProject);
 
// ── Stats & Activity ──────────────────────────────────────────────
router.get('/:id/stats',    auth(), ctrl.getStats);
router.get('/:id/activity', auth(), ctrl.getActivity);
 
// ── Gantt (dengan evidence) ───────────────────────────────────────
router.get('/:id/gantt', auth(), ctrl.getGantt);
 
// ── Export (JSON atau ZIP+gambar) ─────────────────────────────────
router.get('/:id/export', auth(), ctrl.exportProject);
 
// ── Members ───────────────────────────────────────────────────────
router.post  ('/:id/members',           auth(['admin','executor']), ctrl.addMember);
router.put   ('/:id/members/:userId',   auth(['admin','executor']), ctrl.updateMemberRole);
router.delete('/:id/members/:userId',   auth(['admin','executor']), ctrl.removeMember);
 
// ── Kanban Board ──────────────────────────────────────────────────
router.get('/:id/board',   auth(), ctrl.getBoard);
router.get('/:id/columns', auth(), ctrl.getBoard);  // alias
 
// ── Columns ───────────────────────────────────────────────────────
router.post  ('/:id/columns',         auth(['admin','executor']), ctrl.addColumn);
router.put   ('/:id/columns/:colId',  auth(['admin','executor']), ctrl.updateColumn);
router.delete('/:id/columns/:colId',  auth(['admin','executor']), ctrl.deleteColumn);
 
// ── Tasks (dengan multer upload.single('attachment')) ─────────────
router.get   ('/:id/tasks',              auth(), ctrl.listTasks);
router.post  ('/:id/tasks',              auth(), upload.single('attachment'), ctrl.createTask);
router.post  ('/:id/tasks/reorder',      auth(), ctrl.reorderTasks);
router.get   ('/:id/tasks/:taskId',      auth(), ctrl.getTask);
router.put   ('/:id/tasks/:taskId',      auth(), upload.single('attachment'), ctrl.updateTask);
router.delete('/:id/tasks/:taskId',      auth(['admin','executor']), ctrl.deleteTask);
 
// ── Serve gambar attachment task secara langsung ──────────────────
router.get('/:id/tasks/:taskId/image', auth(), async (req, res) => {
  try {
    const db = require('../config/db');
    const { taskId } = req.params;
 
    const [[task]] = await db.query(
      'SELECT attachment FROM project_tasks WHERE id=?', [taskId]
    );
 
    if (!task?.attachment)
      return res.status(404).json({ message: 'Tidak ada gambar attachment' });
 
    const filepath = path.join(__dirname, '../uploads/project', task.attachment);
    if (!fs.existsSync(filepath))
      return res.status(404).json({ message: 'File gambar tidak ditemukan' });
 
    res.sendFile(filepath);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
});
 
// ── Task Comments ─────────────────────────────────────────────────
router.post  ('/:id/tasks/:taskId/comments',         auth(), ctrl.addComment);
router.put   ('/:id/tasks/:taskId/comments/:cid',    auth(), ctrl.updateComment);
router.delete('/:id/tasks/:taskId/comments/:cid',    auth(), ctrl.deleteComment);
 
// ── Labels ────────────────────────────────────────────────────────
router.post  ('/:id/labels',            auth(['admin','executor']), ctrl.addLabel);
router.put   ('/:id/labels/:labelId',   auth(['admin','executor']), ctrl.updateLabel);
router.delete('/:id/labels/:labelId',   auth(['admin','executor']), ctrl.deleteLabel);
 
module.exports = router;