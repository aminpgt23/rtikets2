// routes/maintenance.js
// Mount point: app.use('/api/maintenance', require('./routes/maintenance'))

const express = require('express');
const router = express.Router();

// Import sub‑router
const machines = require('./maintenance.machines');
const tasks = require('./maintenance.tasks');
const stats = require('./maintenance.stats');
const permitted = require('./maintenance.permitted');

// Logging untuk memastikan router terdaftar
console.log('[Maintenance Router] Mounting sub-routers...');

router.use('/machines', machines);
router.use('/tasks', tasks);
router.use('/permitted-users', permitted);
router.use('/', stats);   // summary & analytics

module.exports = router;
