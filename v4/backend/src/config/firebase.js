const admin = require('firebase-admin');

// Ganti dengan path ke service account key Anda
const serviceAccount = require('../serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const messaging = admin.messaging();

module.exports = { admin, messaging };