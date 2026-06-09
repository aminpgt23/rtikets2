importScripts('https://www.gstatic.com/firebasejs/10.7.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.2/firebase-messaging-compat.js');

// Replace with your actual values (copied from .env)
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

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw] Background message:', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.png',
    data: payload.data,
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.ticket_id
    ? `/tickets/${event.notification.data.ticket_id}`
    : '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let client of windowClients) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});