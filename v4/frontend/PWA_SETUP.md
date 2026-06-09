# PWA Setup Guide — E-Ticket v3

## Cara Aktifkan PWA

### 1. Install dependencies
```bash
npm install
# vite-plugin-pwa sudah ada di package.json
```

### 2. Jalankan (Development)
```bash
npm run dev
```
Service worker aktif di dev mode karena `devOptions: { enabled: true }`.

Buka Chrome → DevTools → Application → Service Workers  
Harusnya tampil `http://localhost:3000/dev-sw.js`.

### 3. Build untuk Production (Full PWA)
```bash
npm run build
npm run preview   # test PWA di localhost:4173
```

Setelah build, Vite otomatis generate:
- `dist/sw.js` — service worker (Workbox)
- `dist/manifest.webmanifest` — manifest PWA
- `dist/registerSW.js` — script register

### 4. Cek PWA di Chrome
1. Buka Chrome → DevTools (F12)
2. Tab **Application** → **Service Workers** — harus ada SW registered
3. Tab **Application** → **Manifest** — harus muncul icon, name, dll
4. Tab **Lighthouse** → centang **Progressive Web App** → Run audit

### 5. Install ke Perangkat

**Android (Chrome):**  
Buka site → menu ⋮ → "Add to Home Screen" atau  
Muncul banner otomatis setelah beberapa kali kunjungan

**iOS (Safari):**  
Buka site di Safari → Share button → "Add to Home Screen"  
*(iOS tidak support beforeinstallprompt, harus manual)*

**Desktop Chrome:**  
Klik ikon install di address bar (sisi kanan)

---

## Troubleshooting

**SW tidak muncul di dev?**  
Pastikan `devOptions.enabled: true` di `vite.config.js`

**"Cannot find module 'virtual:pwa-register'"?**  
Belum install: `npm install -D vite-plugin-pwa`

**PWA tidak bisa di-install?**  
Checklist:
- [ ] HTTPS (wajib di production, localhost OK untuk dev)
- [ ] Manifest valid (ada di Application tab)
- [ ] Service Worker registered
- [ ] Icon 192×192 dan 512×512 tersedia di `/logo.png`

**Cache lama muncul?**  
Chrome DevTools → Application → Storage → Clear site data
