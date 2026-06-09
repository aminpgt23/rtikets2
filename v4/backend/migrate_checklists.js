const pool = require('./src/config/db');

async function migrate() {
  try {
    console.log("Creating machine_checklists...");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS machine_checklists (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        machine_id INT UNSIGNED NOT NULL,
        item_name VARCHAR(255) NOT NULL,
        is_required BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (machine_id) REFERENCES machines(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log("Creating maintenance_record_checklists...");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS maintenance_record_checklists (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        record_id INT UNSIGNED NOT NULL,
        checklist_id INT UNSIGNED NOT NULL,
        is_checked BOOLEAN DEFAULT FALSE,
        notes VARCHAR(255) DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (record_id) REFERENCES maintenance_records(id) ON DELETE CASCADE,
        FOREIGN KEY (checklist_id) REFERENCES machine_checklists(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log("Migration complete.");
    process.exit(0);
  } catch (e) {
    console.error("Migration failed:", e);
    process.exit(1);
  }
}

migrate();
