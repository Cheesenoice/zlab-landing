import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from './migrations.ts';
import { initSchema } from './schema.ts';
import { seedDatabase } from './seed.ts';
import { seedAssignments } from './seed-assignments.ts';
import { seedIeltsPractice } from './seed-ielts.ts';
import { seedIeltsV3 } from './seed-ielts-v3.ts';
import { seedTimetable } from './seed-timetable.ts';
import { applyDemoProfiles } from './demo-profiles.ts';
import { seedDenseCampus } from './seed-dense-campus.ts';

const globalForDb = globalThis as typeof globalThis & { zlabDatabase?: DatabaseSync };

function initializeSeed(db: DatabaseSync, seedId: string, seed: () => void): void {
  const applied = db.prepare('SELECT id FROM schema_migrations WHERE id = ?');
  if (applied.get(seedId)) return;

  // Keep one-time markers so deleting demo content survives a restart.
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!applied.get(seedId)) {
      seed();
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
  // Vercel's application directory is read-only. This demo store is per instance.
  const dataDirectory = process.env.VERCEL === '1'
    ? path.join(tmpdir(), 'zlab')
    : path.join(process.cwd(), 'data');
  mkdirSync(dataDirectory, { recursive: true });
  const db = new DatabaseSync(path.join(dataDirectory, 'zlab.db'));
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    initSchema(db);
    runMigrations(db);
    const freshDemo = !db.prepare('SELECT 1 FROM users LIMIT 1').get();
    seedDatabase(db);
    initializeSeed(db, 'seed_timetable_v1', () => {
      if (!db.prepare('SELECT 1 FROM timetable_slots LIMIT 1').get()) seedTimetable(db);
    });
    initializeSeed(db, 'seed_assignments_v1', () => seedAssignments(db));
    initializeSeed(db, 'seed_ielts_v1', () => seedIeltsPractice(db));
    initializeSeed(db, 'seed_ielts_v3', () => seedIeltsV3(db));
    initializeSeed(db, 'seed_dense_campus_v1', () => seedDenseCampus(db));
    if (freshDemo) db.exec("UPDATE classes SET is_demo=1 WHERE id LIKE 'cls-%'");
    if (db.prepare("SELECT 1 FROM schema_migrations WHERE id='seed_puzzle_programs_v1'").get()) {
      initializeSeed(db, 'seed_puzzle_profiles_v1', () => applyDemoProfiles(db));
    }
  } catch (error) {
    db.close();
    throw error;
  }
  globalForDb.zlabDatabase = db;
  return db;
}
