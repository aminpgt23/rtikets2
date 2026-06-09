# E-Ticket IT Helpdesk v3.0
**React + Express — iOS 17 Design Kit**

## Stack
- **Frontend**: React 18 + Vite + React Router v6 + Recharts
- **Backend**: Express.js + MySQL2 + JWT
- **Design**: iOS 17 Human Interface Guidelines (Apple System Colors, Blur, Pill badges)

---

## Fitur Lengkap v3

### UI / Design
- ✅ Seluruh UI menggunakan **iOS 17 Kit** — Apple system colors, blur sidebar/topbar, pill badges, modal animation, iOS toggle switch
- ✅ Dark mode lengkap dengan iOS dark palette
- ✅ Responsive mobile-first

### Dashboard
- ✅ **Quick Actions grid** — shortcut semua menu
- ✅ **Recent Activity** sidebar — update ticket real-time dengan dot status
- ✅ **Tombol Chat WA** di setiap baris tabel requester
- ✅ Stat cards dengan iOS style, weekly trend chart

### Tickets
- ✅ Filter status, prioritas, sort
- ✅ Kolom **Lokasi** dan **Device** tampil di tabel
- ✅ Tombol WhatsApp mini di kolom Requester (buka `wa.me/` blank tab)
- ✅ Accept ticket **wajib** pilih executor (validasi backend + frontend)
- ✅ SQMPEST dari dropdown variants yang dikonfigurasi admin

### Reports
- ✅ **Export CSV dengan date range** (dari–hingga) + quick-select per bulan
- ✅ **Executor Performance** — dual progress bar: % selesai vs belum selesai per executor
- ✅ Chart: monthly, pie by category, priority bars, top executor

### Halaman Baru
- ✅ **SLA Monitor** — progress bar per ticket waiting, merah/orange/hijau
- ✅ **My Work** — halaman executor/admin untuk update job_status langsung
- ✅ **Profile** hero card dengan tombol Chat WA

### Users
- ✅ Field `no_wa` tampil di tabel + tombol WA icon
- ✅ Role: user / executor / admin

### Backend
- ✅ `GET /api/tickets/executor-stats` — performa executor (close vs open)
- ✅ `GET /api/tickets/export?from=&to=` — export dengan date range

---

## Quick Start

```bash
# 1. Database
mysql -u root -p < database.sql

# 2. Backend
cd backend && cp .env.example .env
# Edit .env: DB_HOST, DB_USER, DB_PASS, JWT_SECRET
npm install && npm run dev   # → http://localhost:5000

# 3. Frontend
cd frontend && npm install && npm run dev   # → http://localhost:3000
```

## Default Accounts
| NIP | Password | Role |
|---|---|---|
| admin001 | password | admin |
| exec001 | password | executor |
| user001 | password | user |
