# R-Ticket — E-Ticket IT Helpdesk, Maintenance & Jobs Management

**R-Ticket** (a.k.a. *E-Ticket IT Helpdesk v3.0*) adalah aplikasi web **PWA** (Progressive Web App) untuk:

- **Helpdesk / Ticketing IT** — pembuatan, penugasan, dan pelacakan tiket bantuan.
- **Maintenance Management** — manajemen mesin, jadwal, dan record maintenance beserta foto bukti.
- **Project Tasking** — papan Kanban untuk manajemen project & task.
- **Daily Jobs** — pencatatan pekerjaan harian per departemen dengan checklist & approval.

Dilengkapi **AI Assistant** (Groq / Llama), **push notification** (Firebase Cloud Messaging), login **biometrik / pattern lock**, dan desain bergaya **iOS 17**.

> Seluruh kode aplikasi berada di dalam folder [`v4/`](./v4).

---

## Daftar Isi

- [Tech Stack](#tech-stack)
- [Fitur Utama](#fitur-utama)
- [Struktur Repository](#struktur-repository)
- [Arsitektur](#arsitektur)
- [Prasyarat](#prasyarat)
- [Instalasi & Menjalankan](#instalasi--menjalankan)
- [Konfigurasi Environment](#konfigurasi-environment)
- [Akun Default](#akun-default)
- [Role & Hak Akses](#role--hak-akses)
- [Ringkasan REST API](#ringkasan-rest-api)
- [Skema Database](#skema-database)
- [PWA & Push Notification](#pwa--push-notification)
- [AI Assistant](#ai-assistant)
- [Catatan Keamanan](#catatan-keamanan)

---

## Tech Stack

### Frontend (`v4/frontend`)
- **React 18** + **Vite 5**
- **React Router v6** (routing + proteksi berbasis role)
- **Recharts** (grafik dashboard & laporan)
- **axios** (HTTP client dengan interceptor JWT)
- **Firebase** (Cloud Messaging / push notification)
- **vite-plugin-pwa** + **Workbox** (service worker, installable PWA, offline cache)
- **lucide-react** (ikon), **react-hot-toast** (notifikasi UI), **date-fns**, **xlsx** (export)

### Backend (`v4/backend`)
- **Node.js** + **Express.js 4**
- **MySQL** via **mysql2** (connection pool)
- **JWT** (`jsonwebtoken`) untuk autentikasi, **bcryptjs** untuk hashing password
- **helmet**, **cors**, **express-rate-limit**, **morgan** (keamanan & logging)
- **multer** (upload file/gambar), **sharp** (proses gambar)
- **exceljs** / **xlsx** / **pdfkit** (export laporan Excel & PDF), **archiver** / **adm-zip**
- **firebase-admin** (kirim push notification)

### Desain
- **iOS 17 Human Interface Guidelines** — Apple system colors, blur sidebar/topbar, pill badges, animasi modal, iOS toggle switch
- Dark mode penuh + responsive mobile-first

---

## Fitur Utama

### Tickets (Helpdesk)
- Buat tiket dengan kategori, prioritas, lokasi, device, dan lampiran.
- Filter status/prioritas, sorting, dan pencarian.
- Accept ticket **wajib** memilih executor (validasi frontend + backend).
- Komentar/timeline per tiket, notifikasi otomatis ke admin & requester.
- **SLA Monitor** — progress bar per tiket waiting (merah/oranye/hijau).
- **Reports** — export CSV per rentang tanggal, performa executor, chart bulanan/kategori/prioritas.
- Tombol **Chat WhatsApp** (`wa.me/`) di tabel requester & profil.

### Maintenance
- Manajemen **mesin**, **jadwal**, dan **record** (foto *before/after*).
- **Personnel** dengan role maintenance tersendiri (admin / editor / viewer / 4g3s).
- **Analytics**, **SLA Maintenance**, **Shift Calendar**, kategori & varian SQMPEST.
- Export record ke **PDF** dan **Excel/CSV**.

### Project Tasking
- **Kanban board** per project: kolom, task, label, member, drag-reorder.
- Komentar task, activity log, statistik project.
- AI chat khusus konteks project.

### Daily Jobs
- Pekerjaan harian per **departemen** dengan **checklist item**, **attachment**, dan **komentar**.
- Workflow status: `draft → submitted → reviewed → approved / rejected`.
- Summary, monitoring, dan export CSV.

### Lainnya
- **Knowledge Base** (artikel/KB), **User Management**, **Settings**.
- **Notifications** in-app + **push** (FCM).
- **AI Assistant** global berbasis konteks data sesuai role.
- **Auth**: login NIP+password, **biometrik (WebAuthn)**, **pattern lock**, **reset password via WhatsApp**.

---

## Struktur Repository

```
rtikets2/
├── .gitignore                 # mengecualikan serviceAccountKey.json
├── .vscode/
└── v4/
    ├── README.md              # README ringkas modul v4
    ├── database.sql           # dump skema MySQL (database: `explorer`)
    ├── check.js               # skrip cek koneksi DB sederhana
    ├── backend/               # API Express.js
    │   ├── .env.example
    │   ├── package.json
    │   └── src/
    │       ├── index.js             # entry point Express
    │       ├── config/              # db.js, firebase.js
    │       ├── middleware/          # auth.js (JWT), upload*.js (multer)
    │       ├── controllers/         # logika tiap modul
    │       ├── routes/              # definisi endpoint REST
    │       └── migrations/          # SQL migrasi tambahan
    └── frontend/              # React + Vite PWA
        ├── package.json
        ├── vite.config.js           # config Vite + PWA + proxy /api
        ├── server.js                # static server untuk hasil build (port 3000)
        ├── public/                  # ikon, manifest, service worker FCM
        └── src/
            ├── main.jsx, App.jsx     # bootstrap & routing
            ├── context/             # AuthContext, SettingContext
            ├── hooks/               # useFCM, useSettings
            ├── components/          # Layout, modal, dll.
            ├── pages/               # halaman tiap modul
            └── utils/               # api.js (axios), helpers, firebase
```

---

## Arsitektur

```
┌──────────────────────┐         /api (proxy)        ┌──────────────────────┐
│   Frontend (React)   │  ───────────────────────▶   │   Backend (Express)  │
│  Vite PWA  :3000     │   axios + JWT Bearer token  │        :5000         │
│                      │  ◀───────────────────────   │                      │
└──────────┬───────────┘                             └──────────┬───────────┘
           │                                                    │
           │ Firebase Cloud Messaging (push)                    │ mysql2 pool
           ▼                                                    ▼
   ┌────────────────┐                                  ┌──────────────────┐
   │  Firebase FCM  │  ◀── firebase-admin (backend) ── │   MySQL Database  │
   └────────────────┘                                  └──────────────────┘
```

- **Autentikasi**: login menghasilkan **JWT** (disimpan di `localStorage`). Setiap request menyertakan header `Authorization: Bearer <token>`. Middleware [`auth(roles)`](./v4/backend/src/middleware/auth.js) memverifikasi token & mengecek role.
- **Routing API** terpusat di [`v4/backend/src/routes/index.js`](./v4/backend/src/routes/index.js) dengan prefix `/api`.
- **Frontend** mem-proxy `/api` ke backend (lihat `server` block di [`vite.config.js`](./v4/frontend/vite.config.js)). Proteksi route berbasis role didefinisikan di [`App.jsx`](./v4/frontend/src/App.jsx).
- **Upload file** disimpan di `backend/src/uploads/...` dan disajikan secara statis.

---

## Prasyarat

- **Node.js** 18+ dan **npm**
- **MySQL** 8.x (dump dibuat dengan MySQL 8.0)
- *(Opsional)* Akun **Firebase** untuk push notification → file `serviceAccountKey.json`
- *(Opsional)* **Groq API key** untuk fitur AI Assistant

---

## Instalasi & Menjalankan

### 1. Database

```bash
# Buat database lalu import skema (dump memakai nama database `explorer`)
mysql -u root -p < v4/database.sql
```

> Catatan: dump pada `v4/database.sql` menggunakan nama database **`explorer`**. Sesuaikan `DB_NAME` di `.env` dengan database yang Anda buat.

### 2. Backend

```bash
cd v4/backend
cp .env.example .env
# Edit .env: DB_HOST, DB_USER, DB_PASS, DB_NAME, JWT_SECRET, dll.
npm install
npm run dev            # mode development (nodemon) → http://localhost:5000
# atau: npm start      # mode production
```

### 3. Frontend

```bash
cd v4/frontend
npm install
npm run dev            # Vite dev server → http://localhost:3000
# Build produksi:
npm run build          # output ke dist/
npm run serve          # serve dist/ via `serve` di port 3000
# atau jalankan static server kustom:
node server.js         # express static, port 3000
```

Akses aplikasi di **http://localhost:3000**.

---

## Konfigurasi Environment

File [`v4/backend/.env.example`](./v4/backend/.env.example):

| Variable | Deskripsi | Contoh |
|---|---|---|
| `PORT` | Port server backend | `5000` |
| `DB_HOST` | Host MySQL | `127.0.0.1` |
| `DB_USER` | User MySQL | `root` |
| `DB_PASS` | Password MySQL | `yourpassword` |
| `DB_NAME` | Nama database | `eticket` / `explorer` |
| `JWT_SECRET` | Secret untuk sign JWT (**wajib diganti**) | `change_me` |
| `JWT_EXPIRES_IN` | Masa berlaku token | `7d` |
| `CLIENT_URL` | Origin frontend untuk CORS | `http://localhost:3000` |
| `UPLOAD_DIR` | Folder upload | `uploads` |
| `MAX_UPLOAD_MB` | Batas ukuran upload | `10` |
| `NODE_ENV` | Environment | `development` |

Variabel tambahan yang dipakai fitur tertentu (set bila digunakan):

| Variable | Dipakai oleh |
|---|---|
| `GROQ_API_KEY` | AI Assistant ([`aiController.js`](./v4/backend/src/controllers/aiController.js)) |
| `serviceAccountKey.json` | Firebase Admin / push ([`config/firebase.js`](./v4/backend/src/config/firebase.js)) — letakkan di `backend/src/`, sudah di-`.gitignore` |

---

## Akun Default

| NIP | Password | Role |
|---|---|---|
| `admin001` | `password` | admin |
| `exec001` | `password` | executor |
| `user001` | `password` | user |

> Ganti password default ini sebelum dipakai di lingkungan nyata.

---

## Role & Hak Akses

| Role | Akses utama |
|---|---|
| `user` | Buat & lihat tiket sendiri (My Request), knowledge base, profil |
| `executor` | Kerjakan tiket (My Work), update job status, SLA, project, maintenance |
| `admin` | Akses penuh: users, settings, reports, semua modul |
| `4g3s` | Role khusus dengan akses modul maintenance (lihat middleware maintenance) |

Selain role pada tabel `users`, modul **maintenance** punya role tersendiri di tabel `maintenance_personnel` (admin / editor / viewer / 4g3s) yang dicek oleh middleware `maintAccess` & `maintAuth`.

---

## Ringkasan REST API

Base URL: `/api`. Semua endpoint (kecuali login & beberapa endpoint auth biometrik/reset) memerlukan header `Authorization: Bearer <token>`.

### Auth
| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/auth/login` | Login dengan NIP + password |
| GET | `/auth/me` | Data user saat ini |
| PUT | `/auth/profile` | Update profil |
| GET | `/auth/bio-status` | Cek status biometrik/pola |
| POST | `/auth/bio/register` · `/auth/bio/login` · `/auth/bio/remove` | Biometrik (WebAuthn) |
| POST | `/auth/pattern/register` · `/auth/pattern/login` | Pattern lock |
| POST | `/auth/reset-request` · `/auth/reset-confirm` | Reset password via WhatsApp |

### Users
`GET /users` · `GET /users/executors` · `GET /users/invited` · `GET/POST/PUT/DELETE /users/:id`

### Tickets
| Method | Endpoint |
|---|---|
| GET | `/tickets`, `/tickets/:id`, `/tickets/stats`, `/tickets/dashboard`, `/tickets/reports`, `/tickets/executor-stats`, `/tickets/export` |
| POST | `/tickets` (dengan upload `attachment`), `/tickets/:id/comment` |
| PUT | `/tickets/:id` |
| DELETE | `/tickets/:id` |

### Notifications & Settings
`GET /notifications` · `GET /notifications/unread` · `PUT /notifications/:id/read` · `GET/PUT /settings`

### AI
`GET /ai/context` · `GET /ai/search` · `POST /ai/chat` · `POST /projects/ai/chat`

### Knowledge Base
`GET /kb` · `GET /kb/:id` · `POST /kb` · `PUT /kb/:id` · `DELETE /kb/:id`

### FCM (Push token)
`POST /fcm/save` · `DELETE /fcm/delete`

### Projects (prefix `/projects`)
- Projects: `GET /` · `POST /` · `GET/PUT/DELETE /:id`
- Tasks: `GET/POST /:id/tasks` · `POST /:id/tasks/reorder` · `GET/PUT/DELETE /:id/tasks/:taskId`
- Board/Columns: `GET /:id/board` · `GET/POST /:id/columns` · `PUT/DELETE /:id/columns/:colId`
- Members: `POST /:id/members` · `PUT/DELETE /:id/members/:userId`
- Comments: `POST/PUT/DELETE /:id/tasks/:taskId/comments[/:cid]`
- Labels: `POST /:id/labels` · `PUT/DELETE /:id/labels/:labelId`
- Lainnya: `GET /my-tasks` · `GET /:id/stats` · `GET /:id/activity`

### Daily Jobs (prefix `/daily-jobs`)
- Departments: `GET/POST/PUT/DELETE /departments[/:id]` + members
- Jobs: `GET/POST /` · `GET/PUT/DELETE /:id` · `POST /:id/action/:action` (submit/recall/review/approve/reject)
- Checklist: `PUT /:id/items` · `PATCH /items/:itemId/toggle`
- Attachments: `POST /:id/attachments` · `DELETE /attachments/:attId` · `GET /file/:filename`
- Comments: `POST /:id/comments` · `DELETE /comments/:cid`
- Lainnya: `GET /summary` · `GET /export`

### Maintenance (prefix `/maintenance`)
- Personnel: `GET/POST /personnel` · `PUT /personnel/:userId/role` · `DELETE /personnel/:userId` · `GET /users`
- Machines: `GET/POST /machines` · `PUT/DELETE /machines/:id`
- Schedules: `GET /schedules`, `/schedules/recent` · `POST /schedules` · `PUT/DELETE /schedules/:id`
- Records: `GET /records`, `/records/:id` · `POST/PUT/DELETE /records[/:id]` · `GET /records/export`, `/records/export/pdf`
- Analytics & SLA: `GET /analytics` · `GET /sla`
- Shift Calendar: `GET /shift-calendar` · `POST /shift-calendar`, `/shift-calendar/bulk` · `DELETE /shift-calendar/:id`
- Form helpers: `GET /categories` · `GET /sqmpest-variants`

> Sebagian endpoint maintenance juga di-mount terpisah di `app.use('/api/maintenance', ...)` melalui sub-router (`machines`, `tasks`, `stats`, `permitted-users`).

### Health
`GET /health` → `{ status: 'ok', time }`

---

## Skema Database

Skema lengkap ada di [`v4/database.sql`](./v4/database.sql) (MySQL, charset `utf8mb4`). Sekitar **40 tabel**, di antaranya:

- **Core**: `users`, `user_biometrics`, `user_departments`, `departments`, `settings`, `password_reset_tokens`
- **Tickets**: `tickets`, `ticket_logs`, `notifications`, `kb_articles`
- **Push**: `fcm_tokens`, `push_queue_table`
- **Daily Jobs**: `daily_jobs`, `daily_job_items`, `daily_job_attachments`, `daily_job_comments`
- **Projects**: `projects`, `project_columns`, `project_tasks`, `project_labels`, `project_members`, `project_task_comments`, `project_task_labels`, `project_activity`
- **Maintenance**: `machines`, `machine_schedules`, `maintenance_records`, `maintenance_photos`, `maintenance_personnel`, `maintenance_schedules`, `maintenance_tasks`, `maintenance_logs`, dan tabel pendukung lainnya

---

## PWA & Push Notification

- Dikonfigurasi via **vite-plugin-pwa** (strategy `injectManifest`) di [`vite.config.js`](./v4/frontend/vite.config.js) — installable, offline cache, auto-update, app shortcuts (Buat Ticket, Maintenance, Daily Jobs).
- Service worker FCM di `frontend/public/firebase-messaging-sw.js`.
- Backend mengirim notifikasi via **firebase-admin** ([`config/firebase.js`](./v4/backend/src/config/firebase.js), `fcmController.js`); token perangkat disimpan di tabel `fcm_tokens`.

---

## AI Assistant

- Backend memanggil **Groq API** (model `llama-3.3-70b-versatile`, OpenAI-compatible) langsung via HTTPS tanpa SDK tambahan — lihat [`aiController.js`](./v4/backend/src/controllers/aiController.js).
- Memerlukan environment variable **`GROQ_API_KEY`**.
- Konteks yang diberikan ke AI **difilter berdasarkan role** (admin melihat seluruh data, executor hanya data terkait dirinya).

---

## Catatan Keamanan

- **Wajib** mengganti `JWT_SECRET` dan password akun default sebelum produksi.
- `serviceAccountKey.json` dan kredensial sensitif **jangan** di-commit (sudah diatur di `.gitignore`).
- [`config/db.js`](./v4/backend/src/config/db.js) memiliki kredensial fallback hard-coded untuk development — pastikan selalu mengandalkan nilai dari `.env` di lingkungan nyata.
- Backend sudah memakai `helmet`, `cors` (whitelist origin), dan `express-rate-limit` pada `/api` dan `/api/auth`.

---

*README ini mendokumentasikan struktur dan cara kerja aplikasi di folder `v4/`. Untuk ringkasan modul, lihat juga [`v4/README.md`](./v4/README.md).*
