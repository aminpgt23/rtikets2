// require('dotenv').config();
// const express     = require('express');
// const cors        = require('cors');
// const helmet      = require('helmet');
// const morgan      = require('morgan');
// const rateLimit   = require('express-rate-limit');
// const path        = require('path');
// const routes      = require('./routes');

// const app  = express();
// app.set('trust proxy', 1);
// const PORT = process.env.PORT || 5000;

// // Security
// app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// app.use(cors({
//   origin: process.env.CLIENT_URL || 'http://localhost:3000',
//   origin: process.env.CLIENT_URL || 'https://amynt.my.id',
//   credentials: true,
// }));
// app.use(morgan('dev'));

// // Rate limiting
// app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many requests' }));
// app.use('/api',      rateLimit({ windowMs: 1 * 60 * 1000,  max: 300 }));

// // Body parsing
// app.use(express.json({ limit: '20mb' }));
// app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// // Static uploads
// app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// // API Routes
// app.use('/api', routes);

// // Health check
// app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// app.use('/api/maintenance', require('./routes/maintenance'));


// // 404
// app.use((_req, res) => res.status(404).json({ message: 'Not found' }));

// // Global error handler
// app.use((err, _req, res, _next) => {
//   console.error(err);
//   if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'File too large' });
//   res.status(500).json({ message: err.message || 'Internal server error' });
// });

// app.listen(PORT, () => console.log(`🚀 E-Ticket API running on http://localhost:${PORT}`));


require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const rateLimit   = require('express-rate-limit');
const path        = require('path');
const routes      = require('./routes');

const app  = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;

// Security
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// app.use(cors({
//   origin: process.env.CLIENT_URL || 'http://localhost:3000',
//   origin: process.env.CLIENT_URL || 'https://amynt.my.id',
//   credentials: true,
// }));
app.use(cors({
  origin: [
    process.env.CLIENT_URL || 'http://localhost:3000',
    'https://amynt.my.id'
  ],
  credentials: true,
}));
app.use(morgan('dev'));

// Rate limiting
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many requests' }));
app.use('/api',      rateLimit({ windowMs: 1 * 60 * 1000,  max: 300 }));

// Body parsing
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Static uploads — maintenance
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Static uploads — project (gambar task)
app.use('/uploads/project',
  express.static(path.join(__dirname, 'uploads/project'))
);
// juga serve dari src/uploads/project (path internal)
app.use('/uploads/project',
  express.static(path.join(__dirname, './uploads/project'))
);

// API Routes
app.use('/api', routes);

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/api/maintenance', require('./routes/maintenance'));

// app.use('/api/daily-jobs', require('./routes/dailyJobs'));
// 404
app.use((_req, res) => res.status(404).json({ message: 'Not found' }));

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'File too large' });
  res.status(500).json({ message: err.message || 'Internal server error' });
});

// Di server.js, tambahkan sebelum app.listen
app.use((err, req, res, next) => {
  console.error('=== ERROR DETAILS ===');
  console.error('Time:', new Date().toISOString());
  console.error('URL:', req.method, req.url);
  console.error('Body:', JSON.stringify(req.body).substring(0, 200));
  console.error('Headers:', req.headers);
  console.error('Error:', err);
  console.error('Stack:', err.stack);
  console.error('===================');
  
  res.status(err.status || 500).json({
    message: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message,
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

app.listen(PORT, () => console.log(`🚀 E-Ticket API running on http://localhost:${PORT}`));