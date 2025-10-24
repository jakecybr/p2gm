import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { mkdirSync } from 'fs';
import { config } from '../config';

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    // Ensure data directory exists
    const dbDir = dirname(config.database.path);
    mkdirSync(dbDir, { recursive: true });

    // Open database
    db = new Database(config.database.path);

    // Enable foreign keys
    db.pragma('foreign_keys = ON');

    // Initialize schema
    const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf-8');
    db.exec(schema);

    console.log(`✓ Database initialized at ${config.database.path}`);
  }

  return db;
}

export function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}
