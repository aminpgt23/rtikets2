# Project Tasking API — Documentation
# E-Ticket System v3 — Modul Tambahan (Additive)

Base URL: `http://localhost:5000/api`
Auth: Bearer Token (JWT) di header `Authorization`

---

## 🗄 DATABASE TABLES (Baru — tidak ada perubahan tabel existing)

| Tabel                  | Deskripsi                                   |
|------------------------|---------------------------------------------|
| `projects`             | Entitas project utama                       |
| `project_members`      | Peserta project + project_role              |
| `project_columns`      | Kolom Kanban per project                    |
| `project_tasks`        | Task dalam project                          |
| `project_task_labels`  | Relasi many-to-many task ↔ label            |
| `project_labels`       | Label/tag custom per project                |
| `project_task_comments`| Komentar pada task                          |
| `project_activity`     | Activity log (audit trail)                  |

---

## 🔐 Role & Akses

### System Role (existing)
| Role     | Deskripsi                                      |
|----------|------------------------------------------------|
| admin    | Full akses semua project                       |
| executor | Bisa jadi manager/member project               |
| user     | Bisa jadi member/viewer project                |

### Project Role (baru)
| project_role | Bisa Create Project | Manage Members | Create Task | Update All Tasks | View |
|--------------|---------------------|----------------|-------------|------------------|------|
| manager      | ❌ (admin saja)     | ✅             | ✅          | ✅               | ✅   |
| member       | ❌                  | ❌             | ✅          | Own tasks only   | ✅   |
| viewer       | ❌                  | ❌             | ❌          | ❌               | ✅   |

---

## 📋 ENDPOINTS

### Projects

| Method | Endpoint             | Auth            | Deskripsi                  |
|--------|----------------------|-----------------|----------------------------|
| GET    | /projects            | Any             | List project (scoped)       |
| POST   | /projects            | admin           | Buat project baru           |
| GET    | /projects/my-tasks   | Any             | Task saya (lintas project)  |
| GET    | /projects/:id        | Member          | Detail project + board info |
| PUT    | /projects/:id        | admin/executor  | Update project              |
| DELETE | /projects/:id        | admin           | Hapus project               |
| GET    | /projects/:id/stats  | Member          | Statistik project           |
| GET    | /projects/:id/activity| Member         | Activity log                |

### Members

| Method | Endpoint                         | Auth           | Deskripsi           |
|--------|----------------------------------|----------------|---------------------|
| POST   | /projects/:id/members            | admin/executor | Tambah member       |
| PUT    | /projects/:id/members/:userId    | admin/executor | Update role member  |
| DELETE | /projects/:id/members/:userId    | admin/executor | Keluarkan member    |

### Board & Columns

| Method | Endpoint                       | Auth           | Deskripsi              |
|--------|--------------------------------|----------------|------------------------|
| GET    | /projects/:id/board            | Member         | Kanban board + tasks   |
| POST   | /projects/:id/columns          | admin/executor | Tambah kolom           |
| PUT    | /projects/:id/columns/:colId   | admin/executor | Update kolom           |
| DELETE | /projects/:id/columns/:colId   | admin/executor | Hapus kolom (kosong)   |

### Tasks

| Method | Endpoint                              | Auth           | Deskripsi               |
|--------|---------------------------------------|----------------|-------------------------|
| GET    | /projects/:id/tasks                   | Member         | List tasks (filter)     |
| POST   | /projects/:id/tasks                   | Member         | Buat task baru          |
| POST   | /projects/:id/tasks/reorder           | Member         | Drag-drop reorder       |
| GET    | /projects/:id/tasks/:taskId           | Member         | Detail task             |
| PUT    | /projects/:id/tasks/:taskId           | Member         | Update / move task      |
| DELETE | /projects/:id/tasks/:taskId           | admin/executor | Hapus task              |

### Comments

| Method | Endpoint                                          | Auth   | Deskripsi          |
|--------|---------------------------------------------------|--------|--------------------|
| POST   | /projects/:id/tasks/:taskId/comments              | Member | Tambah komentar    |
| PUT    | /projects/:id/tasks/:taskId/comments/:cid         | Author | Edit komentar      |
| DELETE | /projects/:id/tasks/:taskId/comments/:cid         | Author/Manager | Hapus komentar |

### Labels

| Method | Endpoint                            | Auth           | Deskripsi      |
|--------|-------------------------------------|----------------|----------------|
| POST   | /projects/:id/labels                | admin/executor | Buat label     |
| PUT    | /projects/:id/labels/:labelId       | admin/executor | Update label   |
| DELETE | /projects/:id/labels/:labelId       | admin/executor | Hapus label    |

---

## 📝 Request / Response Examples

### POST /api/projects
```json
{
  "name": "Website Redesign 2025",
  "description": "Redesign portal intranet perusahaan",
  "priority": "high",
  "color": "#007AFF",
  "icon": "globe",
  "start_date": "2025-01-01",
  "due_date": "2025-03-31"
}
```

### POST /api/projects/:id/members
```json
{
  "user_id": 5,
  "project_role": "member"
}
```

### POST /api/projects/:id/tasks
```json
{
  "column_id": 2,
  "title": "Desain wireframe halaman login",
  "description": "Buat wireframe menggunakan Figma",
  "priority": "high",
  "assignee_id": 5,
  "due_date": "2025-01-15",
  "estimated_h": 4.5,
  "label_ids": [1, 3],
  "cover_color": "#FF9500"
}
```

### POST /api/projects/:id/tasks/reorder (Drag & Drop)
```json
{
  "tasks": [
    { "id": 12, "column_id": 3, "position": 0 },
    { "id": 8,  "column_id": 3, "position": 1 },
    { "id": 5,  "column_id": 2, "position": 0 }
  ]
}
```

### GET /api/projects/:id/board → Response
```json
[
  {
    "id": 1, "name": "Todo", "color": "#8E8E93", "position": 0,
    "tasks": [
      {
        "id": 10, "title": "Setup environment",
        "priority": "medium", "assignee_id": 3,
        "assignee_name": "Deni Teknisi",
        "due_date": "2025-01-10",
        "labels": [
          { "id": 1, "name": "Feature", "color": "#007AFF" }
        ]
      }
    ]
  },
  { "id": 2, "name": "In Progress", "color": "#007AFF", "tasks": [...] },
  { "id": 3, "name": "Review",      "color": "#FF9500", "tasks": [...] },
  { "id": 4, "name": "Done",        "color": "#34C759", "tasks": [...] }
]
```

---

## 🚀 Setup

```bash
# 1. Jalankan migrasi database
mysql -u root -p nama_database < src/migrations/project_tasking.sql

# 2. Tidak perlu npm install tambahan — modul ini hanya menggunakan
#    mysql2 dan middleware yang sudah ada

# 3. Restart server
npm run dev
```

---

## 🏗 Arsitektur

```
src/
├── controllers/
│   ├── projectsController.js   ← BARU (additive)
│   └── [existing controllers tidak diubah]
├── routes/
│   ├── projectRoutes.js        ← BARU (additive)
│   └── index.js                ← DIMODIFIKASI: +2 baris saja
├── migrations/
│   └── project_tasking.sql     ← BARU (8 tabel baru)
└── middleware/
    └── [tidak diubah]
```

## ✅ Apa yang TIDAK berubah
- `authController.js` — tidak diubah
- `ticketsController.js` — tidak diubah
- `usersController.js` — tidak diubah
- `settingsController.js` — tidak diubah
- `notificationsController.js` — tidak diubah
- `knowledgeController.js` — tidak diubah
- `middleware/auth.js` — tidak diubah
- `middleware/upload.js` — tidak diubah
- `config/db.js` — tidak diubah
- `index.js` (main server) — tidak diubah
- Tabel database existing — tidak diubah
