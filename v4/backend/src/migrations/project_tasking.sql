-- ══════════════════════════════════════════════════════════════════════════
-- PROJECT TASKING MODULE — Database Migration (Additive Only)
-- Jalankan: mysql -u root -p eticket < project_tasking.sql
-- ══════════════════════════════════════════════════════════════════════════

-- ── 1. PROJECTS ──────────────────────────────────────────────────────────
-- Entitas project utama. Admin bisa membuat project, assign members dari
-- semua role (user, executor, admin).
CREATE TABLE IF NOT EXISTS projects (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(200)    NOT NULL,
  description TEXT            DEFAULT NULL,
  status      ENUM('active','on_hold','completed','archived')
              NOT NULL DEFAULT 'active',
  priority    ENUM('low','medium','high','critical')
              NOT NULL DEFAULT 'medium',
  color       VARCHAR(7)      NOT NULL DEFAULT '#007AFF',  -- hex color for board
  icon        VARCHAR(50)     NOT NULL DEFAULT 'folder',   -- lucide icon name
  start_date  DATE            DEFAULT NULL,
  due_date    DATE            DEFAULT NULL,
  owner_id    INT UNSIGNED    NOT NULL,                    -- admin who created it
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_status   (status),
  INDEX idx_owner    (owner_id),
  INDEX idx_due_date (due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 2. PROJECT MEMBERS ───────────────────────────────────────────────────
-- Peserta project. Bisa dari role manapun (user, executor, admin).
-- project_role berbeda dengan system role:
--   manager  = bisa manage task, assign anggota lain
--   member   = bisa create task, update task yang di-assign ke dirinya
--   viewer   = hanya bisa lihat
CREATE TABLE IF NOT EXISTS project_members (
  id           INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
  project_id   INT UNSIGNED   NOT NULL,
  user_id      INT UNSIGNED   NOT NULL,
  project_role ENUM('manager','member','viewer')
               NOT NULL DEFAULT 'member',
  joined_at    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_proj_user (project_id, user_id),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  INDEX idx_project (project_id),
  INDEX idx_user    (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 3. PROJECT COLUMNS (Kanban Columns) ──────────────────────────────────
-- Kolom kanban per project. Default: Todo, In Progress, Review, Done.
-- Urutan ditentukan oleh field `position`.
CREATE TABLE IF NOT EXISTS project_columns (
  id         INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED   NOT NULL,
  name       VARCHAR(100)   NOT NULL,
  color      VARCHAR(7)     NOT NULL DEFAULT '#8E8E93',
  position   SMALLINT       NOT NULL DEFAULT 0,
  task_limit SMALLINT       DEFAULT NULL,   -- WIP limit (null = unlimited)
  created_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_pos (project_id, position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 4. PROJECT TASK LABELS ───────────────────────────────────────────────
-- Label/tag custom per project (e.g. "Bug", "Feature", "Design")
CREATE TABLE IF NOT EXISTS project_labels (
  id         INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED   NOT NULL,
  name       VARCHAR(80)    NOT NULL,
  color      VARCHAR(7)     NOT NULL DEFAULT '#34C759',
  UNIQUE KEY uq_proj_label (project_id, name),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 5. PROJECT TASKS ─────────────────────────────────────────────────────
-- Task dalam sebuah project. Bisa punya assignee (anggota project).
-- position digunakan untuk drag-and-drop dalam kolom.
CREATE TABLE IF NOT EXISTS project_tasks (
  id           INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
  project_id   INT UNSIGNED   NOT NULL,
  column_id    INT UNSIGNED   NOT NULL,
  title        VARCHAR(300)   NOT NULL,
  description  TEXT           DEFAULT NULL,
  priority     ENUM('low','medium','high','critical')
               NOT NULL DEFAULT 'medium',
  assignee_id  INT UNSIGNED   DEFAULT NULL,   -- anggota project yang mengerjakan
  reporter_id  INT UNSIGNED   NOT NULL,        -- siapa yang membuat task
  due_date     DATE           DEFAULT NULL,
  estimated_h  DECIMAL(5,1)   DEFAULT NULL,    -- estimasi jam
  actual_h     DECIMAL(5,1)   DEFAULT NULL,    -- aktual jam
  position     INT UNSIGNED   NOT NULL DEFAULT 0,
  cover_color  VARCHAR(7)     DEFAULT NULL,    -- warna cover card (opsional)
  attachment   VARCHAR(255)   DEFAULT NULL,    -- filename file lampiran
  is_archived  TINYINT(1)     NOT NULL DEFAULT 0,
  completed_at DATETIME       DEFAULT NULL,
  created_at   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id)  REFERENCES projects(id)       ON DELETE CASCADE,
  FOREIGN KEY (column_id)   REFERENCES project_columns(id) ON DELETE CASCADE,
  FOREIGN KEY (assignee_id) REFERENCES users(id)           ON DELETE SET NULL,
  FOREIGN KEY (reporter_id) REFERENCES users(id)           ON DELETE CASCADE,
  INDEX idx_project   (project_id),
  INDEX idx_column    (column_id),
  INDEX idx_assignee  (assignee_id),
  INDEX idx_col_pos   (column_id, position),
  INDEX idx_archived  (is_archived),
  INDEX idx_due       (due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 6. PROJECT TASK ↔ LABEL (many-to-many) ──────────────────────────────
CREATE TABLE IF NOT EXISTS project_task_labels (
  task_id    INT UNSIGNED NOT NULL,
  label_id   INT UNSIGNED NOT NULL,
  PRIMARY KEY (task_id, label_id),
  FOREIGN KEY (task_id)  REFERENCES project_tasks(id)  ON DELETE CASCADE,
  FOREIGN KEY (label_id) REFERENCES project_labels(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 7. PROJECT TASK COMMENTS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS project_task_comments (
  id         INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
  task_id    INT UNSIGNED   NOT NULL,
  user_id    INT UNSIGNED   NOT NULL,
  message    TEXT           NOT NULL,
  created_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (task_id)  REFERENCES project_tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id)         ON DELETE CASCADE,
  INDEX idx_task (task_id),
  INDEX idx_date (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 8. PROJECT ACTIVITY LOG ──────────────────────────────────────────────
-- Rekam semua perubahan penting di project (audit trail)
CREATE TABLE IF NOT EXISTS project_activity (
  id         INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED   NOT NULL,
  task_id    INT UNSIGNED   DEFAULT NULL,   -- null jika activity di level project
  user_id    INT UNSIGNED   NOT NULL,
  action     VARCHAR(60)    NOT NULL,       -- e.g. 'task_created', 'task_moved', 'member_added'
  detail     TEXT           DEFAULT NULL,   -- JSON detail / deskripsi
  created_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (task_id)    REFERENCES project_tasks(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id)    REFERENCES users(id)     ON DELETE CASCADE,
  INDEX idx_project (project_id),
  INDEX idx_task    (task_id),
  INDEX idx_date    (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ══════════════════════════════════════════════════════════════════════════
-- SEED DATA — Default columns untuk project baru (di-insert via controller)
-- Template ini digunakan di projectsController.js saat create project
-- ══════════════════════════════════════════════════════════════════════════
-- (Tidak ada seed project di sini; columns di-generate otomatis per project)
