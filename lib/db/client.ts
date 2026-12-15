import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from './migrations.ts';
import { initSchema } from './schema.ts';
import { seedDatabase } from './seed.ts';

const globalForDb = globalThis as typeof globalThis & { zlabDatabase?: DatabaseSync };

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
  } catch (error) {
    db.close();
    throw error;
  }
  globalForDb.zlabDatabase = db;
  return db;
}
