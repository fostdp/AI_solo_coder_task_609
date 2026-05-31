import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'hydraulic.db');

let db: sqlite3.Database;

export const initDatabase = () => {
  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('数据库连接失败:', err.message);
    } else {
      console.log('已连接到SQLite数据库');
      createTables();
    }
  });
};

const createTables = () => {
  db.run(`
    CREATE TABLE IF NOT EXISTS hydraulic_params (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      pressure_diff REAL NOT NULL,
      seal_wear REAL NOT NULL,
      piston_diameter REAL DEFAULT 100,
      seal_clearance REAL DEFAULT 0.02,
      viscosity REAL DEFAULT 0.03,
      seal_length REAL DEFAULT 20,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS leakage_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      params_id INTEGER,
      pressure_diff REAL NOT NULL,
      seal_wear REAL NOT NULL,
      leakage_rate REAL NOT NULL,
      friction_force REAL NOT NULL,
      temperature REAL DEFAULT 40,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (params_id) REFERENCES hydraulic_params (id)
    )
  `);
};

export const getDb = () => db;

export default db;
