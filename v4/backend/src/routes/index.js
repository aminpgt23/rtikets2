const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const upload  = require('../middleware/upload');
const path    = require('path');
const db      = require('../config/db');

// ═══════════════ STATIC FILES - HARUS PALING ATAS ═══════════════
router.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const authCtrl    = require('../controllers/authController');
const usersCtrl   = require('../controllers/usersController');
const ticketsCtrl = require('../controllers/ticketsController');
const notifCtrl   = require('../controllers/notificationsController');
const settCtrl    = require('../controllers/settingsController');
const kbCtrl      = require('../controllers/knowledgeController');
const projectRoutes = require('./projectRoutes');
const fcmCtrl     = require('../controllers/fcmController');
const maintCtrl   = require('../controllers/maintenanceController');
// const DailyJobs   = require('../controllers/dailyJobsController');
const dailyJobsRoutes = require('./dailyJobsRoutes');
const aiCtrl      = require('../controllers/aiController');

// ── Auth ──────────────────────────────────────────────────────────
router.post('/auth/login',   authCtrl.login);
router.get ('/auth/me',      auth(), authCtrl.me);
router.put ('/auth/profile', auth(), authCtrl.updateProfile);
router.get ('/auth/profile/audit', auth(), authCtrl.profileAudit);
router.get ('/auth/profile/behavior', auth(), authCtrl.profileBehavior);


// Biometrik (fingerprint / WebAuthn)
router.get ('/auth/bio-status',           authCtrl.bioStatus);          // cek apakah user punya bio/pola
router.post('/auth/bio/register',   auth(), authCtrl.registerBiometric);
router.post('/auth/bio/login',             authCtrl.loginBiometric);
router.post('/auth/bio/remove',     auth(), authCtrl.removeBiometric);
 
// Pola (pattern lock)
router.post('/auth/pattern/register', auth(), authCtrl.registerPattern);
router.post('/auth/pattern/login',          authCtrl.loginPattern);
 
// Reset password via WhatsApp
router.post('/auth/reset-request',  authCtrl.resetPasswordRequest);  // kirim link ke admin WA
router.post('/auth/reset-confirm',  authCtrl.resetPasswordConfirm);  // konfirmasi token + ganti pw

// ── Users ──────────────────────────────────────────────────────────
router.get('/users',           auth('admin'), usersCtrl.list);
router.get('/users/executors', auth(['admin','executor']), usersCtrl.executors);
router.get('/users/invited',   auth(), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, email, role, nip FROM users WHERE status='active' ORDER BY name ASC`
    );
    res.json(rows);
  } catch (e) {
    console.error('[GET users/invited]', e);
    res.status(500).json({ message: 'Server error' });
  }
});
router.get   ('/users/:id',  auth('admin'), usersCtrl.getById);
router.post  ('/users',      auth('admin'), usersCtrl.create);
router.put   ('/users/:id',  auth('admin'), usersCtrl.update);
router.delete('/users/:id',  auth('admin'), usersCtrl.remove);

// ── Tickets ────────────────────────────────────────────────────────
router.get ('/tickets/stats',           auth(), ticketsCtrl.stats);
router.get ('/tickets/dashboard',       auth(['admin','executor']), ticketsCtrl.dashboardSummary);
router.get ('/tickets/reports',         auth('admin'), ticketsCtrl.reports);
router.get ('/tickets/executor-stats',  auth('admin'), ticketsCtrl.executorStats);
router.get ('/tickets/export',          auth('admin'), ticketsCtrl.export);
router.get ('/tickets',                 auth(), ticketsCtrl.list);
router.get ('/tickets/:id',             auth(), ticketsCtrl.getById);
router.post('/tickets',                 auth(), upload.single('attachment'), ticketsCtrl.create);
router.put ('/tickets/:id',             auth(['admin','executor']), ticketsCtrl.update);
router.post('/tickets/:id/comment',     auth(), ticketsCtrl.addComment);
router.delete('/tickets/:id',           auth('admin'), ticketsCtrl.remove);

// ── Notifications ──────────────────────────────────────────────────
router.get('/notifications',          auth(), notifCtrl.list);
router.get('/notifications/unread',   auth(), notifCtrl.unreadCount);
router.put('/notifications/:id/read', auth(), notifCtrl.markRead);

// ── Settings ───────────────────────────────────────────────────────
router.get('/settings',  auth(), settCtrl.get);
router.put('/settings',  auth('admin'), settCtrl.update);

// ── AI ─────────────────────────────────────────────────────────────
router.get('/ai/context', auth(), aiCtrl.getContext);
router.get('/ai/search',  auth(), aiCtrl.search);
router.post('/ai/chat',   auth(), aiCtrl.chat);

// ── Knowledge Base ─────────────────────────────────────────────────
router.get   ('/kb',     auth(), kbCtrl.list);
router.get   ('/kb/:id', auth(), kbCtrl.getById);
router.post  ('/kb',     auth('admin'), kbCtrl.create);
router.put   ('/kb/:id', auth('admin'), kbCtrl.update);
router.delete('/kb/:id', auth('admin'), kbCtrl.remove);

// ── Project Tasking ──────────────────────────────────────────────
router.use('/projects', projectRoutes);


router.use('/daily-jobs', dailyJobsRoutes);   

// ── FCM Token ────────────────────────────────────────────────────
router.post  ('/fcm/save',   auth(), fcmCtrl.saveToken);
router.delete('/fcm/delete', auth(), fcmCtrl.deleteToken);

// ═══════════════════════════════════════════════════════════════════
// MAINTENANCE — Full Routes
// ═══════════════════════════════════════════════════════════════════

const uploadMaintenance = upload.fields([
  { name: 'before', maxCount: 5 },
  { name: 'after',  maxCount: 5 },
]);

// ── Middleware: cek apakah user adalah maintenance personnel ──────
// Akses dasar: admin sistem, atau terdaftar di maintenance_personnel
const maintAccess = () => {
  return async (req, res, next) => {
    try {
      if (req.user.role === 'admin') return next();
      const [[personnel]] = await db.query(
        'SELECT role FROM maintenance_personnel WHERE user_id=?',
        [req.user.id]
      );
      if (personnel) return next();
      // Izinkan juga user dengan role '4g3s' di tabel users (user role, bukan maintenance role)
      if (req.user.role === '4g3s') return next();
      return res.status(403).json({ message: 'Anda bukan personil maintenance' });
    } catch (e) {
      console.error('[maintAccess]', e);
      res.status(500).json({ message: 'Server error' });
    }
  };
};

const maintAuth = (requiredRole) => {
  return async (req, res, next) => {
    try {
      const [[personnel]] = await db.query(
        'SELECT role FROM maintenance_personnel WHERE user_id=?',
        [req.user.id]
      );
      const maintenanceRole = personnel?.role;

      if (requiredRole === 'edit') {
        // Admin sistem, admin maintenance, editor, atau 4g3s (baik dari tabel users maupun maintenance_personnel)
        if (
          req.user.role === 'admin' ||
          req.user.role === '4g3s' ||
          maintenanceRole === 'admin' ||
          maintenanceRole === 'editor' ||
          maintenanceRole === '4g3s'
        ) {
          return next();
        }
        return res.status(403).json({ message: 'Anda tidak memiliki akses edit' });
      }

      if (requiredRole === 'manage') {
        // Hanya admin sistem/maintenance dan editor yang bisa kelola mesin/jadwal
        if (
          req.user.role === 'admin' ||
          maintenanceRole === 'admin' ||
          maintenanceRole === 'editor'
        ) {
          return next();
        }
        return res.status(403).json({ message: 'Anda tidak memiliki akses untuk mengelola mesin/jadwal' });
      }

      next();
    } catch (e) {
      console.error('[maintAuth]', e);
      res.status(500).json({ message: 'Server error' });
    }
  };
};

// ── Personnel ─────────────────────────────────────────────────────
router.get   ('/maintenance/personnel',              auth(), maintCtrl.listPersonnel);
router.post  ('/maintenance/personnel',              auth('admin'), maintCtrl.addPersonnel);
router.put   ('/maintenance/personnel/:userId/role', auth('admin'), maintCtrl.updatePersonnelRole);
router.delete('/maintenance/personnel/:userId',      auth('admin'), maintCtrl.removePersonnel);
router.get   ('/maintenance/users',                  auth('admin'), maintCtrl.allUsers);

// ── Machines ──────────────────────────────────────────────────────
router.get   ('/maintenance/machines',     auth(), maintAccess(), maintCtrl.listMachines);
router.post  ('/maintenance/machines',     auth(), maintAccess(), maintAuth('manage'), maintCtrl.createMachine);
router.put   ('/maintenance/machines/:id', auth(), maintAccess(), maintAuth('manage'), maintCtrl.updateMachine);
router.delete('/maintenance/machines/:id', auth('admin'), maintCtrl.deleteMachine);

// ── Schedules ─────────────────────────────────────────────────────
router.get   ('/maintenance/schedules/recent', auth(), maintAccess(), maintCtrl.recentSchedules);
router.get   ('/maintenance/schedules',        auth(), maintAccess(), maintCtrl.listSchedules);
router.post  ('/maintenance/schedules',        auth(), maintAccess(), maintAuth('manage'), maintCtrl.createSchedule);
router.put   ('/maintenance/schedules/:id',    auth(), maintAccess(), maintAuth('manage'), maintCtrl.updateSchedule);
router.delete('/maintenance/schedules/:id',    auth('admin'), maintCtrl.deleteSchedule);

// ── Records ───────────────────────────────────────────────────────
router.get   ('/maintenance/records/export/pdf', auth(), maintAccess(), maintCtrl.exportPDF);
router.get   ('/maintenance/records/export',     auth(), maintAccess(), maintCtrl.exportRecords);
router.get   ('/maintenance/records',            auth(), maintAccess(), maintCtrl.listRecords);
router.get   ('/maintenance/records/:id',        auth(), maintAccess(), maintCtrl.getRecord);
router.post  ('/maintenance/records',            auth(), maintAccess(), uploadMaintenance, maintAuth('edit'), maintCtrl.createRecord);
router.put   ('/maintenance/records/:id',        auth(), maintAccess(), uploadMaintenance, maintAuth('edit'), maintCtrl.updateRecord);
router.delete('/maintenance/records/:id',        auth('admin'), maintCtrl.deleteRecord);

// ── Analytics ─────────────────────────────────────────────────────
router.get('/maintenance/analytics', auth(), maintAccess(), maintCtrl.analytics);

// ── SLA Maintenance ───────────────────────────────────────────────
router.get('/maintenance/sla', auth(), maintAccess(), maintCtrl.getSLAMaintenance);

// ── Shift Calendar ────────────────────────────────────────────────
router.get   ('/maintenance/shift-calendar',       auth(), maintCtrl.listShiftCalendar);
router.post  ('/maintenance/shift-calendar',       auth('admin'), maintCtrl.createShiftCalendar);
router.post  ('/maintenance/shift-calendar/bulk',  auth('admin'), maintCtrl.bulkCreateShiftCalendar);
router.delete('/maintenance/shift-calendar/:id',   auth('admin'), maintCtrl.deleteShiftCalendar);

// ── Settings Categories (untuk form maintenance) ──────────────────
router.get('/maintenance/categories', auth(), maintCtrl.getCategories);
router.get('/maintenance/sqmpest-variants', auth(), maintCtrl.getSqmpestVariants);

module.exports = router;


