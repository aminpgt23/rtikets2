const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const upload  = require('../middleware/upload');
const path    = require('path');

const authCtrl    = require('../controllers/authController');
const usersCtrl   = require('../controllers/usersController');
const ticketsCtrl = require('../controllers/ticketsController');
const notifCtrl   = require('../controllers/notificationsController');
const settCtrl    = require('../controllers/settingsController');
const kbCtrl      = require('../controllers/knowledgeController');
const projectRoutes = require('./projectRoutes');
const fcmCtrl = require('../controllers/fcmController');

// ── Auth ──────────────────────────────────────────────────────────
router.post('/auth/login',           authCtrl.login);
router.get ('/auth/me',              auth(), authCtrl.me);
router.put ('/auth/profile',         auth(), authCtrl.updateProfile);

// ── Users ──────────────────────────────────────────────────────────
router.get ('/users',                auth('admin'), usersCtrl.list);
router.get ('/users/executors',      auth(['admin','executor']), usersCtrl.executors);
router.get('/users/invited', auth('admin'), (req, res) => {
  res.json([]);  
});
router.get ('/users/:id',            auth('admin'), usersCtrl.getById);
router.post('/users',                auth('admin'), usersCtrl.create);
router.put ('/users/:id',            auth('admin'), usersCtrl.update);
router.delete('/users/:id',          auth('admin'), usersCtrl.remove);


// ── Tickets ────────────────────────────────────────────────────────
router.get ('/tickets/stats',        auth(), ticketsCtrl.stats);
router.get ('/tickets/dashboard',    auth(['admin','executor']), ticketsCtrl.dashboardSummary);
router.get ('/tickets/reports',      auth('admin'), ticketsCtrl.reports);
router.get ('/tickets/executor-stats', auth('admin'), ticketsCtrl.executorStats);
router.get ('/tickets/export',       auth('admin'), ticketsCtrl.export);
router.get ('/tickets',              auth(), ticketsCtrl.list);
router.get ('/tickets/:id',          auth(), ticketsCtrl.getById);
router.post('/tickets',              auth(), upload.single('attachment'), ticketsCtrl.create);
router.put ('/tickets/:id',          auth(['admin','executor']), ticketsCtrl.update);
router.post('/tickets/:id/comment',  auth(), ticketsCtrl.addComment);
router.delete('/tickets/:id',        auth('admin'), ticketsCtrl.remove);

// ── Notifications ──────────────────────────────────────────────────
router.get ('/notifications',             auth(), notifCtrl.list);
router.get ('/notifications/unread',      auth(), notifCtrl.unreadCount);
router.put ('/notifications/:id/read',    auth(), notifCtrl.markRead);

// ── Settings ───────────────────────────────────────────────────────
router.get ('/settings',             auth(), settCtrl.get);
router.put ('/settings',             auth('admin'), settCtrl.update);

// ── Knowledge Base ─────────────────────────────────────────────────
router.get ('/kb',                   auth(), kbCtrl.list);
router.get ('/kb/:id',               auth(), kbCtrl.getById);
router.post('/kb',                   auth('admin'), kbCtrl.create);
router.put ('/kb/:id',               auth('admin'), kbCtrl.update);
router.delete('/kb/:id',             auth('admin'), kbCtrl.remove);

// ── Static uploads ─────────────────────────────────────────────────
router.use('/uploads', express.static(path.join(__dirname, '../../uploads')));


// ── Project Tasking ──────────────────────────────────────────────
router.use('/projects', projectRoutes);


// fcm token
router.post('/fcm/save',      auth(), fcmCtrl.saveToken);
router.delete('/fcm/delete',  auth(), fcmCtrl.deleteToken);
module.exports = router;
