// routes/maintenance.stats.js
// Summary bulanan & analitik mesin

const express = require('express');
const router  = express.Router();
const db      = require('../config/db');
const auth    = require('../middleware/auth');

/* ─── helper: build machines_detail dari tasks ─── */
async function buildMachinesDetail(workspace_id, month_year) {
  const [tasks] = await db.query(
    `SELECT
       mm.id   AS machine_id,
       mm.name AS machine_name,
       mm.code AS machine_code,
       mt.task_date,
       mt.shift,
       mt.task_name,
       mt.action
     FROM maintenance_tasks mt
     LEFT JOIN maintenance_machines mm ON mt.machine_id = mm.id
     WHERE mt.workspace_id = ?
       AND mt.month_year   = ?
     ORDER BY mm.name, mt.task_date`,
    [workspace_id, month_year]
  );

  const map = {};
  for (const t of tasks) {
    const k = t.machine_id;
    if (!map[k]) {
      map[k] = {
        machine_id:   k,
        machine_name: t.machine_name,
        machine_code: t.machine_code,
        count:        0,
        actions:      [],
      };
    }
    map[k].count++;
    map[k].actions.push({
      date:   t.task_date,
      shift:  t.shift,
      task:   t.task_name,
      action: t.action,
    });
  }
  return Object.values(map).sort((a, b) => b.count - a.count);
}

function prevMonthYear(my) {
  let [y, m] = my.split('-').map(Number);
  m--;
  if (m < 1) { m = 12; y--; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

/* ─── GET /api/maintenance/summary?month_year=YYYY-MM ─── */
router.get('/summary', auth(), async (req, res) => {
  const { month_year } = req.query;
  if (!month_year) return res.status(400).json({ message: 'month_year wajib' });
  if (!/^\d{4}-\d{2}$/.test(month_year))
    return res.status(400).json({ message: 'Format month_year harus YYYY-MM' });

  const wid = req.user.workspace_id || 1;

  try {
    const [[counts]] = await db.query(
      `SELECT
         COUNT(*)                                                  AS total,
         SUM(CASE WHEN status='done'        THEN 1 ELSE 0 END)   AS done,
         SUM(CASE WHEN status='in_progress' THEN 1 ELSE 0 END)   AS in_progress,
         SUM(CASE WHEN status='open'        THEN 1 ELSE 0 END)   AS open_count,
         COUNT(DISTINCT machine_id)                               AS machines_maintained
       FROM maintenance_tasks
       WHERE workspace_id = ? AND month_year = ?`,
      [wid, month_year]
    );

    const machines_detail = await buildMachinesDetail(wid, month_year);

    const prev_my = prevMonthYear(month_year);
    const [[prevCounts]] = await db.query(
      `SELECT
         COUNT(*)               AS total,
         COUNT(DISTINCT machine_id) AS machines_maintained
       FROM maintenance_tasks
       WHERE workspace_id = ? AND month_year = ?`,
      [wid, prev_my]
    );
    const prev_machines_detail = await buildMachinesDetail(wid, prev_my);

    res.json({
      month_year,
      total:               Number(counts.total)               || 0,
      done:                Number(counts.done)                || 0,
      in_progress:         Number(counts.in_progress)         || 0,
      open:                Number(counts.open_count)          || 0,
      machines_maintained: Number(counts.machines_maintained) || 0,
      machines_detail,
      prev_month: {
        month_year:          prev_my,
        total:               Number(prevCounts.total)               || 0,
        machines_maintained: Number(prevCounts.machines_maintained) || 0,
        machines_detail:     prev_machines_detail,
      },
    });
  } catch (e) {
    console.error('[GET summary]', e);
    res.status(500).json({ message: 'Server error', detail: e.message });
  }
});

/* ─── GET /api/maintenance/analytics ─── */
router.get('/analytics', auth(), async (req, res) => {
  const wid = req.user.workspace_id || 1;
  try {
    const [allMachines] = await db.query(
      `SELECT
         mm.id,
         mm.name     AS machine_name,
         mm.code     AS machine_code,
         mm.location,
         COUNT(mt.id)           AS total_count,
         MAX(mt.task_date)      AS last_maintenance,
         SUM(CASE WHEN mt.month_year = DATE_FORMAT(CURDATE(),'%Y-%m') THEN 1 ELSE 0 END) AS this_month
       FROM maintenance_machines mm
       LEFT JOIN maintenance_tasks mt
         ON mt.machine_id = mm.id AND mt.workspace_id = ?
       WHERE mm.workspace_id = ?
       GROUP BY mm.id
       ORDER BY total_count DESC`,
      [wid, wid]
    );

    const parsed = allMachines.map(m => ({
      ...m,
      total_count: Number(m.total_count) || 0,
      this_month:  Number(m.this_month)  || 0,
    }));

    const top_machines  = [...parsed].sort((a, b) => b.total_count - a.total_count).slice(0, 10);
    const rare_machines = [...parsed].sort((a, b) => a.total_count - b.total_count).slice(0, 10);

    // monthly trend: 6 bulan terakhir
    const [monthly_trend] = await db.query(
      `SELECT
         month_year,
         COUNT(*) AS count
       FROM maintenance_tasks
       WHERE workspace_id = ?
         AND task_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY month_year
       ORDER BY month_year ASC`,
      [wid]
    );

    const MONTH_LABELS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    const trend = monthly_trend.map(t => {
      const m = parseInt(t.month_year.split('-')[1]);
      const y = t.month_year.split('-')[0];
      return {
        month_year: t.month_year,
        count:      Number(t.count) || 0,
        label:      `${MONTH_LABELS[m - 1]} ${y.slice(2)}`,
      };
    });

    const [statusBreakdown] = await db.query(
      `SELECT status, COUNT(*) AS count
       FROM maintenance_tasks
       WHERE workspace_id = ?
       GROUP BY status`,
      [wid]
    );

    res.json({
      all_machines:     parsed,
      top_machines,
      rare_machines,
      monthly_trend:    trend,
      status_breakdown: statusBreakdown.map(s => ({
        status: s.status,
        count:  Number(s.count) || 0,
      })),
    });
  } catch (e) {
    console.error('[GET analytics]', e);
    res.status(500).json({ message: 'Server error', detail: e.message });
  }
});

module.exports = router;
