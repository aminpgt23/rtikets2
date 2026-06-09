const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || '127.0.0.1',
  user:               process.env.DB_USER     || 'api_user',
  password:           process.env.DB_PASS     || '123456',
  database:           process.env.DB_NAME     || 'explorer',
  waitForConnections: true,
  connectionLimit:    20,
  queueLimit:         0,
  charset:            'utf8mb4',
  timezone:           'local',
});

module.exports = pool;
