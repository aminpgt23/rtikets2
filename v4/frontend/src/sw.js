// src/sw.js — R-Ticket Service Worker (MINIMAL ICON + RICH MESSAGE)
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
self.skipWaiting();
self.addEventListener('activate', e => e.waitUntil(clients.claim()));

// Firebase
importScripts('https://www.gstatic.com/firebasejs/10.7.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.2/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey:            'AIzaSyBtt_HQzC55eVnmsIyGIXYtK5rMXm7Eh2Q',
  authDomain:        'rticket-812d3.firebaseapp.com',
  projectId:         'rticket-812d3',
  storageBucket:     'rticket-812d3.firebasestorage.app',
  messagingSenderId: '1004822054480',
  appId:             '1:1004822054480:web:ad43f9bae03c48bf6b7355',
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// IndexedDB
const DB_NAME  = 'rticket-notif-db';
const DB_STORE = 'notifications';
const GROUP_TAG = 'rticket-group';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror   = () => reject(req.error);
  });
}

async function getAllNotifs() {
  try {
    const db = await openDB();
    return new Promise((res, rej) => {
      const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror   = () => rej(req.error);
    });
  } catch { return []; }
}

async function addNotif(notif) {
  try {
    const db = await openDB();
    return new Promise((res, rej) => {
      const req = db.transaction(DB_STORE, 'readwrite').objectStore(DB_STORE).add(notif);
      req.onsuccess = () => res(req.result);
      req.onerror   = () => rej(req.error);
    });
  } catch {}
}

async function deleteNotif(id) {
  try {
    const db = await openDB();
    return new Promise((res, rej) => {
      const req = db.transaction(DB_STORE, 'readwrite').objectStore(DB_STORE).delete(id);
      req.onsuccess = () => res();
      req.onerror   = () => rej(req.error);
    });
  } catch {}
}

async function clearAllNotifs() {
  try {
    const db = await openDB();
    return new Promise((res, rej) => {
      const req = db.transaction(DB_STORE, 'readwrite').objectStore(DB_STORE).clear();
      req.onsuccess = () => res();
      req.onerror   = () => rej(req.error);
    });
  } catch {}
}

function formatTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin}m`;
  
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}j`;
  
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}h`;
  
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

// 🎨 Generate inisial avatar sebagai data URL
function generateAvatarSVG(name, size = 64) {
  const initial = (name || 'R').charAt(0).toUpperCase();
  const colors = ['#4f46e5', '#7c3aed', '#2563eb', '#0891b2', '#0d9488', '#059669'];
  const color = colors[Math.abs(hashCode(name)) % colors.length];
  
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="${size/4}" fill="${color}"/>
    <text x="50%" y="55%" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="${size*0.45}" font-weight="bold" dy=".1em">${initial}</text>
  </svg>`;
  
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < (str || '').length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

async function showModernNotification(payload) {
  const senderName = payload.notification?.title || payload.data?.sender_name || 'R-Ticket';
  const message = payload.notification?.body || '';
  const ticketId = payload.data?.ticket_id || null;
  
  const notifData = {
    title: senderName,
    body: message,
    timestamp: Date.now(),
    ticket_id: ticketId,
    url: payload.data?.url || null,
    sender_name: senderName,
    read: false,
  };

  await addNotif(notifData);

  const allNotifs = await getAllNotifs();
  const unreadCount = allNotifs.filter(n => !n.read).length;
  const sortedNotifs = [...allNotifs].reverse();
  const recentNotifs = sortedNotifs.slice(0, 3);

  // Tutup notifikasi lama
  const existing = await self.registration.getNotifications({ tag: GROUP_TAG });
  existing.forEach(n => n.close());

  // Generate avatar untuk sender
  const avatarIcon = generateAvatarSVG(senderName, 128);

  if (allNotifs.length === 1) {
    // Single notification - tampilkan dengan avatar sender
    const n = allNotifs[0];
    await self.registration.showNotification(n.sender_name, {
      body: n.body,
      icon: avatarIcon, // ✅ Inisial avatar sebagai icon
      tag: GROUP_TAG,
      data: { notifId: n.id, ticket_id: n.ticket_id, url: n.url, action: 'open-single' },
      vibrate: [200, 100, 200],
      requireInteraction: true,
      silent: false,
    });
    return;
  }

  // Multiple - tampilkan ringkasan
  const previewLines = recentNotifs.map((n) => 
    `${n.read ? '  ' : '● '}${n.sender_name}: ${n.body.substring(0, 40)}${n.body.length > 40 ? '...' : ''} · ${formatTime(n.timestamp)}`
  ).join('\n');

  const moreCount = allNotifs.length - 3;
  const moreText = moreCount > 0 ? `\n+ ${moreCount} lainnya` : '';

  const bodyText = `${unreadCount} pesan baru\n\n${previewLines}${moreText}`;

  await self.registration.showNotification('R-Ticket', {
    body: bodyText,
    icon: '/logo-192.png',
    tag: GROUP_TAG,
    data: { 
      allNotifIds: allNotifs.map(n => n.id),
      action: 'grouped',
    },
    vibrate: [200, 100, 200],
    requireInteraction: true,
    silent: false,
    actions: [
      { action: 'view-all', title: 'Lihat Semua' },
      { action: 'dismiss', title: 'Tutup' },
    ],
  });
}

// Firebase background message
messaging.onBackgroundMessage(async (payload) => {
  console.log('[sw.js] Background message:', payload);
  await showModernNotification(payload);
});

// Notification click
self.addEventListener('notificationclick', async (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const action = event.action;

  switch (action) {
    case 'dismiss':
      break;

    case 'open-single':
      event.waitUntil((async () => {
        const notifs = await getAllNotifs();
        const target = notifs.find(n => n.id === data.notifId);
        if (target) {
          await deleteNotif(target.id);
          await addNotif({ ...target, read: true });
          
          const url = target.ticket_id 
            ? `/tickets/${target.ticket_id}` 
            : target.url || '/notifications';
          
          await navigateTo(url);
        }
      })());
      break;

    case 'view-all':
    default:
      event.waitUntil((async () => {
        await clearAllNotifs();
        await navigateTo('/notifications');
      })());
      break;
  }
});

async function navigateTo(url) {
  const windowClients = await clients.matchAll({ 
    type: 'window', 
    includeUncontrolled: true 
  });
  
  for (const client of windowClients) {
    if (client.url.includes(url) && 'focus' in client) {
      client.focus();
      return;
    }
  }
  
  for (const client of windowClients) {
    if ('focus' in client) {
      client.focus();
      client.postMessage({ type: 'NAVIGATE', url });
      return;
    }
  }
  
  if (clients.openWindow) {
    await clients.openWindow(url);
  }
}

// Runtime Caching
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkFirst({
    cacheName: 'api-cache',
    networkTimeoutSeconds: 10,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 60 * 5 }),
    ],
  })
);

registerRoute(
  ({ url }) => url.pathname.startsWith('/uploads/'),
  new CacheFirst({
    cacheName: 'uploads-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 7 }),
    ],
  })
);

registerRoute(
  ({ url }) => 
    url.origin === 'https://fonts.googleapis.com' || 
    url.origin === 'https://fonts.gstatic.com',
  new StaleWhileRevalidate({ cacheName: 'fonts-cache' })
);

self.addEventListener('push', (event) => {
  if (event.data) {
    try {
      const payload = event.data.json();
      event.waitUntil(showModernNotification(payload));
    } catch (e) {
      console.error('[sw.js] Push parse error:', e);
    }
  }
});

self.addEventListener('message', async (event) => {
  if (event.data?.type === 'GET_UNREAD_COUNT') {
    const notifs = await getAllNotifs();
    const unread = notifs.filter(n => !n.read).length;
    const allClients = await clients.matchAll({ type: 'window' });
    allClients.forEach(c => c.postMessage({ type: 'UNREAD_COUNT', count: unread }));
  }
  
  if (event.data?.type === 'MARK_ALL_READ') {
    const notifs = await getAllNotifs();
    for (const n of notifs) {
      if (!n.read) {
        await deleteNotif(n.id);
        await addNotif({ ...n, read: true });
      }
    }
  }
});