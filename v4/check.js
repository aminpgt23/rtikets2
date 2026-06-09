const db = require('./backend/src/config/db');
db.query('SELECT t.id, t.created_at, e.name as executor_name FROM tickets t LEFT JOIN users e ON t.executor_id = e.id WHERE e.name IS NOT NULL ORDER BY t.created_at DESC LIMIT 5')
  .then(r => console.log(r[0]))
  .catch(console.error)
  .finally(() => process.exit(0));
