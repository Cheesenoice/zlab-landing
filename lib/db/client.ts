import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { initSchema } from './schema.ts';
import { seedDatabase } from './seed.ts';

const globalForDb = globalThis as typeof globalThis & { zlabDatabase?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (globalForDb.zlabDatabase) return globalForDb.zlabDatabase;
  const dataDirectory = path.join(process.cwd(), 'data');
  mkdirSync(dataDirectory, { recursive: true });
  const db = new DatabaseSync(path.join(dataDirectory, 'zlab.db'));
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  initSchema(db);
  globalForDb.zlabDatabase = db;
  seedDatabase(db);
  return db;
}
