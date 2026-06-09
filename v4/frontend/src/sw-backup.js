// src/sw.js — R-Ticket Service Worker
// Grouped push notifications (WhatsApp-style: 1 alert, banyak notif di dalamnya)
import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

// Precache static assets (auto-filled by Vite PWA)
precacheAndRoute(self.__WB_MANIFEST);

// Firebase messaging for background notifications
importScripts('https://www.gstatic.com/firebasejs/10.7.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.2/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: 'AIzaSyBtt_HQzC55eVnmsIyGIXYtK5rMXm7Eh2Q',
  authDomain: 'rticket-812d3.firebaseapp.com',
  projectId: 'rticket-812d3',
  storageBucket: 'rticket-812d3.firebasestorage.app',
  messagingSenderId: '1004822054480',
  appId: '1:1004822054480:web:ad43f9bae03c48bf6b7355',
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// ─── Grouped Notification Logic ─────────────────────────────
// Tag yang digunakan untuk grouping semua notif dalam satu alert
const GROUP_TAG = 'rticket-notifications';

/**
 * getStoredNotifications / storeNotification — menyimpan daftar notif
 * di IndexedDB agar persistens antar SW lifecycle
 */
const DB_NAME  = 'rticket-sw-db';
const DB_STORE = 'notifs';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      e.target.result.createObjectStore(DB_STORE, { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror   = () => reject(req.error);
  });
}

async function getStoredNotifs() {
  try {
    const db    = await openDB();
    const store = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE);
    return new Promise((res, rej) => {
      const req = store.getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror   = () => rej(req.error);
    });
  } catch { return []; }
}

async function addStoredNotif(notif) {
  try {
    const db    = await openDB();
    const store = db.transaction(DB_STORE, 'readwrite').objectStore(DB_STORE);
    return new Promise((res, rej) => {
      const req = store.add(notif);
      req.onsuccess = () => res(req.result);
      req.onerror   = () => rej(req.error);
    });
  } catch {}
}

async function clearStoredNotifs() {
  try {
    const db    = await openDB();
    const store = db.transaction(DB_STORE, 'readwrite').objectStore(DB_STORE);
    return new Promise((res, rej) => {
      const req = store.clear();
      req.onsuccess = () => res();
      req.onerror   = () => rej(req.error);
    });
  } catch {}
}

/**
 * showGroupedNotification — tampilkan notif tunggal yang merangkum semua
 * pesan yang belum dibaca (mirip WhatsApp)
 */
async function showGroupedNotification(newPayload) {
  // Simpan notif baru
  await addStoredNotif({
    title:     newPayload.notification?.title || 'R-Ticket',
    body:      newPayload.notification?.body  || '',
    timestamp: Date.now(),
    data:      newPayload.data || {},
  });

  const allNotifs = await getStoredNotifs();
  const count     = allNotifs.length;

  // Tutup notif sebelumnya dengan tag yang sama
  const existing = await self.registration.getNotifications({ tag: GROUP_TAG });
  existing.forEach(n => n.close());

  if (count === 1) {
    // Notifikasi tunggal — tampilkan biasa
    const n = allNotifs[0];
    await self.registration.showNotification(n.title, {
      body:  n.body,
      icon:  '/logo-192.png',
      badge: '/logo-192.png',
      tag:   GROUP_TAG,
      data:  { notifs: allNotifs, single: true, ...n.data },
      vibrate: [200, 100, 200],
      requireInteraction: false,
    });
  } else {
    // Notifikasi grup — tampilkan summary (mirip WA)
    const appTitle = 'IT Helpdesk R-Ticket';
    // Baris pertama: ringkasan terbaru
    const latest = allNotifs[allNotifs.length - 1];
    // Body: daftar singkat semua notif
    const lines = allNotifs
      .slice(-5)                     // max 5 baris
      .reverse()
      .map(n => `• ${n.title}: ${n.body}`)
      .join('\n');

    await self.registration.showNotification(appTitle, {
      body: `${count} notifikasi baru\n${lines}`,
      icon:  '/logo-192.png',
      badge: '/logo-192.png',
      tag:   GROUP_TAG,
      data:  { notifs: allNotifs, single: false },
      vibrate: [200, 100, 200],
      requireInteraction: false,
      // Android: gunakan InboxStyle jika tersedia
      actions: [
        { action: 'open',    title: '📬 Buka Semua' },
        { action: 'dismiss', title: '✕ Tutup' },
      ],
    });
  }
}

// ─── Background Message Handler ───────────────────────────────
messaging.onBackgroundMessage(async (payload) => {
  console.log('[sw.js] Background message:', payload);
  await showGroupedNotification(payload);
});

// ─── Notification Click Handler ───────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};

  if (event.action === 'dismiss') {
    // Hapus stored notifs saat dismiss
    event.waitUntil(clearStoredNotifs());
    return;
  }

  // Tentukan URL tujuan
  let urlToOpen = '/notifications'; // Default: buka halaman notifikasi
  if (data.single && data.ticket_id) {
    urlToOpen = `/tickets/${data.ticket_id}`;
  }

  event.waitUntil(
    (async () => {
      await clearStoredNotifs(); // Reset setelah dibuka
      const windowClients = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windowClients) {
        if ('focus' in client) {
          client.focus();
          // Kirim pesan ke app agar navigasi ke halaman notif
          client.postMessage({ type: 'NAVIGATE', url: urlToOpen });
          return;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })()
  );
});

// ─── Runtime Caching ──────────────────────────────────────────
registerRoute(
  /^https?:\/\/.*\/api\//,
  new NetworkFirst({
    cacheName: 'api-cache',
    plugins: [new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 60 * 5 })],
    networkTimeoutSeconds: 10,
  })
);
registerRoute(
  /^https?:\/\/.*\/uploads\//,
  new CacheFirst({
    cacheName: 'uploads-cache',
    plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 7 })],
  })
);