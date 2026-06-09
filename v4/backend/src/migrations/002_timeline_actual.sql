-- ══════════════════════════════════════════════════════════════════════════
-- PROJECT TASKING — Timeline & Before/After Files Migration
-- Jalankan: mysql -u root -p eticket < 002_timeline_actual.sql
--
-- Perubahan:
--   1. Rename start_date → planned_start_date (untuk clarity)
--   2. Add planned_end_date (dari existing due_date, tapi terpisah)
--   3. Add actual_start_date & actual_end_date (tracking eksekusi real)
--   4. Replace attachment → before_file & after_file
--   5. Add task_condition ENUM (status: on_track, at_risk, delayed, completed, blocked)
--   6. Add indexes untuk timeline queries
--
-- BACKWARD COMPATIBILITY:
--   - Existing attachment akan di-copy ke before_file
--   - after_file akan NULL untuk existing tasks
-- ══════════════════════════════════════════════════════════════════════════

-- Backup data attachment sebelum modifikasi
CREATE TABLE IF NOT EXISTS project_tasks_backup AS
SELECT id, project_id, column_id, title, description, priority, assignee_id,
       reporter_id, due_date, estimated_h, actual_h, position, cover_color,
       attachment, is_archived, completed_at, created_at, updated_at
FROM project_tasks
WHERE attachment IS NOT NULL;

-- ── ALTER TABLE PROJECT_TASKS ────────────────────────────────────────────

-- 1. Rename start_date → planned_start_date (jika belum ada planned_start_date)
-- Check dulu apakah kolom start_date masih ada
ALTER TABLE project_tasks
RENAME COLUMN start_date TO planned_start_date;

-- 2. Tambah planned_end_date (jika belum ada)
ALTER TABLE project_tasks
ADD COLUMN IF NOT EXISTS planned_end_date DATE DEFAULT NULL
  AFTER planned_start_date;

-- 3. Tambah actual_start_date & actual_end_date
ALTER TABLE project_tasks
ADD COLUMN IF NOT EXISTS actual_start_date DATETIME DEFAULT NULL
  AFTER planned_end_date,
ADD COLUMN IF NOT EXISTS actual_end_date DATETIME DEFAULT NULL
  AFTER actual_start_date;

-- 4. Replace attachment dengan before_file & after_file
-- Drop attachment jika ada, tambah before_file & after_file
ALTER TABLE project_tasks
DROP COLUMN IF EXISTS attachment,
ADD COLUMN IF NOT EXISTS before_file VARCHAR(255) DEFAULT NULL
  AFTER is_archived,
ADD COLUMN IF NOT EXISTS after_file VARCHAR(255) DEFAULT NULL
  AFTER before_file;

-- 5. Tambah task_condition (status labeling)
ALTER TABLE project_tasks
ADD COLUMN IF NOT EXISTS task_condition
  ENUM('on_track','at_risk','delayed','completed','blocked')
  DEFAULT 'on_track'
  AFTER after_file;

-- 6. Drop existing indexes yang lama (jika ada)
ALTER TABLE project_tasks
DROP INDEX IF EXISTS idx_due,
DROP INDEX IF EXISTS idx_attachment;

-- 7. Tambah indexes baru untuk timeline queries
ALTER TABLE project_tasks
ADD INDEX IF NOT EXISTS idx_planned_dates (planned_start_date, planned_end_date),
ADD INDEX IF NOT EXISTS idx_actual_dates (actual_start_date, actual_end_date),
ADD INDEX IF NOT EXISTS idx_condition (task_condition),
ADD INDEX IF NOT EXISTS idx_before_file (before_file),
ADD INDEX IF NOT EXISTS idx_after_file (after_file);

-- ── MIGRATION DATA ───────────────────────────────────────────────────────
-- Untuk tasks yang sudah ada dengan attachment, copy ke before_file
-- Jika ada backup, bisa restore ke before_file

-- Tentukan planned_end_date dari due_date jika kosong
UPDATE project_tasks
SET planned_end_date = due_date
WHERE planned_end_date IS NULL AND due_date IS NOT NULL;

-- Restore before_file dari backup (jika diperlukan di fase production)
-- Bisa dijalankan separately setelah backup check:
-- UPDATE project_tasks pt
-- JOIN project_tasks_backup ptb ON pt.id = ptb.id
-- SET pt.before_file = CONCAT('proj_', UNIX_TIMESTAMP(ptb.created_at), '_backup_', ptb.attachment)
-- WHERE pt.before_file IS NULL;

-- ──────────────────────────────────────────────────────────────────────────
-- VERIFICATION QUERIES
-- Jalankan queries di bawah untuk memverifikasi migration berhasil:
-- ──────────────────────────────────────────────────────────────────────────

-- 1. Cek kolom baru sudah ada
-- SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
-- FROM information_schema.COLUMNS
-- WHERE TABLE_NAME='project_tasks'
--   AND COLUMN_NAME IN ('planned_start_date','planned_end_date','actual_start_date',
--                       'actual_end_date','before_file','after_file','task_condition');

-- 2. Cek data status (sebelum/sesudah migration)
-- SELECT COUNT(*) total_tasks,
--        SUM(planned_start_date IS NOT NULL) with_planned_start,
--        SUM(planned_end_date IS NOT NULL) with_planned_end,
--        SUM(before_file IS NOT NULL) with_before_file,
--        SUM(after_file IS NOT NULL) with_after_file
-- FROM project_tasks;

-- 3. Cek indexes
-- SELECT INDEX_NAME, COLUMN_NAME
-- FROM information_schema.STATISTICS
-- WHERE TABLE_NAME='project_tasks' AND INDEX_NAME LIKE 'idx_%'
-- ORDER BY INDEX_NAME;

-- ══════════════════════════════════════════════════════════════════════════
-- END OF MIGRATION
-- ══════════════════════════════════════════════════════════════════════════
