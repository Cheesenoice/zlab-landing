import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from './migrations.ts';
import { initSchema } from './schema.ts';
import { seedDatabase } from './seed.ts';
import { seedTimetable } from './seed-timetable.ts';

const globalForDb = globalThis as typeof globalThis & { zlabDatabase?: DatabaseSync };

function initializeTimetable(db: DatabaseSync): void {
  const seedId = 'seed_timetable_v1';
  const applied = db.prepare('SELECT id FROM schema_migrations WHERE id = ?');
  if (applied.get(seedId)) return;

  // Keep a one-time marker so deleting a seeded slot survives a restart.
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!applied.get(seedId)) {
      if (!db.prepare('SELECT 1 FROM timetable_slots LIMIT 1').get()) seedTimetable(db);
      db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)').run(seedId, new Date().toISOString());
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function getDb(): DatabaseSync {
  if (globalForDb.zlabDatabase) return globalForDb.zlabDatabase;
  const dataDirectory = path.join(process.cwd(), 'data');
  mkdirSync(dataDirectory, { recursive: true });
  const db = new DatabaseSync(path.join(dataDirectory, 'zlab.db'));
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    initSchema(db);
    runMigrations(db);
    seedDatabase(db);
    initializeTimetable(db);
  } catch (error) {
    db.close();
    throw error;
  }
  globalForDb.zlabDatabase = db;
  return db;
}
