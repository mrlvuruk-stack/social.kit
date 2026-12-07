import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL } from './schema';

const globalForDb = globalThis as unknown as {
  __solvarkDb?: DatabaseSync;
  __solvarkDbPath?: string;
};

function isServerlessRuntime(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NOW_REGION
  );
}

export function resolveDbPath(): string {
  const configured = process.env.SOLVARK_DB_PATH;
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
  }
  if (isServerlessRuntime()) {
    return path.join(os.tmpdir(), 'solvark.db');
  }
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), 'data', 'solvark.db');
}

export function getDb(): DatabaseSync {
  const dbPath = resolveDbPath();
  if (globalForDb.__solvarkDb && globalForDb.__solvarkDbPath === dbPath) {
    return globalForDb.__solvarkDb;
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('PRAGMA journal_mode = WAL;');
  } catch {
    db.exec('PRAGMA journal_mode = DELETE;');
  }
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA_SQL);

  globalForDb.__solvarkDb = db;
  globalForDb.__solvarkDbPath = dbPath;
  return db;
}

export function resetDbForTests(): void {
  if (globalForDb.__solvarkDb) {
    try {
      globalForDb.__solvarkDb.close();
    } catch {
      // ignore close errors in test teardown
    }
    globalForDb.__solvarkDb = undefined;
    globalForDb.__solvarkDbPath = undefined;
  }
}
