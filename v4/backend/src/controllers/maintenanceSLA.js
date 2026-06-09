// ═══════════════════════════════════════════════════════════════════
// SLA MAINTENANCE — Jadwal kelewat tanpa pengerjaan
// Tambahkan fungsi ini ke maintenanceController.js
// ═══════════════════════════════════════════════════════════════════

// Paste fungsi ini di dalam maintenanceController.js (sebelum module.exports atau di akhir)

exports.getSLAMaintenance = async (req, res) => {
  try {
    const { days = 30, status, machine_id } = req.query;

    // ── 1. Jadwal maintenance yang sudah lewat dan belum ada record ──
    let whereSchedule = `WHERE ms.scheduled_at < CURDATE()`;
    const paramsSchedule = [];
    if (machine_id) { whereSchedule += ' AND ms.machine_id = ?'; paramsSchedule.push(machine_id); }

    const [overdueSchedules] = await db.query(`
      SELECT
        ms.id AS schedule_id,
        ms.scheduled_at,
        ms.notes AS schedule_notes,
        ms.created_at AS schedule_created_at,
        mm.id AS machine_id,
        mm.name AS machine_name,
        mm.code AS machine_code,
        mm.location,
        DATEDIFF(CURDATE(), ms.scheduled_at) AS days_overdue,
        (
          SELECT COUNT(*)
          FROM maintenance_records mr
          WHERE mr.machine_id = ms.machine_id
            AND mr.schedule_id = ms.id
        ) AS record_count,
        u.name AS created_by_name
      FROM maintenance_schedules ms
      JOIN maintenance_machines mm ON ms.machine_id = mm.id
      LEFT JOIN users u ON ms.created_by = u.id
      ${whereSchedule}
      HAVING record_count = 0
      ORDER BY days_overdue DESC
    `, paramsSchedule);

    // ── 2. Jadwal dari machine_schedules (legacy) yang kelewat ───────
    const [overdueOld] = await db.query(`
      SELECT
        ms.id AS schedule_id,
        ms.start_date AS scheduled_at,
        ms.notes AS schedule_notes,
        ms.created_at AS schedule_created_at,
        m.id AS machine_id,
        m.name AS machine_name,
        m.machine_code AS machine_code,
        m.location,
        DATEDIFF(CURDATE(), ms.start_date) AS days_overdue,
        (
          SELECT COUNT(*)
          FROM maintenance_records mr
          WHERE mr.schedule_id = ms.id
        ) AS record_count,
        ms.status AS schedule_status,
        u.name AS created_by_name,
        p.name AS pic_name
      FROM machine_schedules ms
      JOIN machines m ON ms.machine_id = m.id
      LEFT JOIN users u ON ms.created_by = u.id
      LEFT JOIN users p ON ms.pic_user_id = p.id
      WHERE ms.start_date < CURDATE()
        AND ms.status IN ('scheduled', 'in_progress')
      HAVING record_count = 0
      ORDER BY days_overdue DESC
    `).catch(() => [[]]).then(r => r[0] || []);

    // ── 3. Stats SLA ───────────────────────────────────────────────
    const [totalSchedules] = await db.query(`
      SELECT COUNT(*) AS total FROM maintenance_schedules
      WHERE scheduled_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
    `, [+days]);

    const [doneSchedules] = await db.query(`
      SELECT COUNT(DISTINCT ms.id) AS done
      FROM maintenance_schedules ms
      WHERE ms.scheduled_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
        AND EXISTS (
          SELECT 1 FROM maintenance_records mr
          WHERE mr.machine_id = ms.machine_id AND mr.schedule_id = ms.id
        )
    `, [+days]);

    const totalCount = totalSchedules[0]?.total || 0;
    const doneCount = doneSchedules[0]?.done || 0;
    const slaRate = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 100;

    // ── 4. Mesin tanpa maintenance dalam 30 hari terakhir ──────────
    const [neverMaintained] = await db.query(`
      SELECT
        mm.id, mm.name, mm.code, mm.location,
        MAX(mr.work_date) AS last_maintenance,
        DATEDIFF(CURDATE(), MAX(mr.work_date)) AS days_since_last,
        COUNT(mr.id) AS total_records
      FROM maintenance_machines mm
      LEFT JOIN maintenance_records mr ON mr.machine_id = mm.id AND mr.status = 'done'
      WHERE mm.status = 'active'
      GROUP BY mm.id
      HAVING last_maintenance IS NULL OR days_since_last > 30
      ORDER BY days_since_last DESC, last_maintenance IS NULL DESC
    `).catch(() => [[]]).then(r => r[0] || []);

    res.json({
      overdue_schedules: overdueSchedules,
      overdue_old: overdueOld,
      never_maintained: neverMaintained,
      stats: {
        total_schedules: totalCount,
        done_count: doneCount,
        overdue_count: overdueSchedules.length + overdueOld.length,
        sla_rate: slaRate,
        never_maintained_count: neverMaintained.length,
      }
    });
  } catch (e) {
    console.error('[getSLAMaintenance]', e);
    res.status(500).json({ message: 'Server error: ' + e.message });
  }
};
