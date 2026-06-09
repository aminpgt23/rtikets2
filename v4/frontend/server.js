const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// Logging untuk debug (opsional)
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Sajikan file statis dari folder dist
app.use(express.static(path.join(__dirname, 'dist')));

// Fallback untuk SPA (semua rute yang tidak ditemukan dikembalikan ke index.html)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Frontend server running at http://localhost:${PORT}`);
});