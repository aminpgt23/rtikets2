// src/firebaseClient.js
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: 'AIzaSyBtt_HQzC55eVnmsIyGIXYtK5rMXm7Eh2Q',
  authDomain: 'rticket-812d3.firebaseapp.com',
  projectId: 'rticket-812d3',
  storageBucket: 'rticket-812d3.firebasestorage.app',
  messagingSenderId: '1004822054480',
  appId: '1:1004822054480:web:ad43f9bae03c48bf6b7355',
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

export { messaging, getToken, onMessage };