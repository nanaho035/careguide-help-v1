import Database from 'better-sqlite3';

export const db = new Database('careguide.db');
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT, phone TEXT, email TEXT,
  city TEXT, service TEXT, provider_id TEXT,
  payload TEXT, created_at TEXT DEFAULT (datetime('now'))
);
`);
