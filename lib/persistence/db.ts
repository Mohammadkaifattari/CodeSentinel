import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

/**
 * Standalone SQLite persistence layer using better-sqlite3.
 *
 * The database file lives at data/codesentinel.db (gitignored). A single
 * connection is opened lazily and reused. All access goes through the query
 * functions exported here; callers never touch SQL directly.
 *
 * NOTE: this module is Node-only. It must never be imported from a client
 * component. Guard with "server-only" at import sites.
 */

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "codesentinel.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  runMigrations(db);
  return db;
}

function runMigrations(d: Database.Database): void {
  d.exec(`
    CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL CHECK (mode IN ('baseline', 'advanced')),
      target TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','running','completed','completed_with_errors','failed','cancelled')),
      started_at INTEGER,
      completed_at INTEGER,
      error TEXT,
      config_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS phases (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','running','completed','failed')),
      started_at INTEGER,
      completed_at INTEGER,
      duration_ms INTEGER
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      sequence INTEGER NOT NULL,
      kind TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      agent TEXT,
      phase TEXT,
      summary TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      UNIQUE(run_id, sequence)
    );

    CREATE TABLE IF NOT EXISTS findings (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      severity TEXT NOT NULL CHECK (severity IN ('critical','high','medium','low')),
      verification_state TEXT NOT NULL
        CHECK (verification_state IN ('confirmed','needs_review','discarded')),
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      cwe TEXT,
      file_path TEXT NOT NULL,
      start_line INTEGER NOT NULL,
      end_line INTEGER NOT NULL,
      discard_reason TEXT,
      severity_reasoning TEXT NOT NULL,
      remediation TEXT,
      evidence_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS traced_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      finding_id TEXT NOT NULL REFERENCES findings(id) ON DELETE CASCADE,
      step_index INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      start_line INTEGER NOT NULL,
      end_line INTEGER NOT NULL,
      snippet TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      finding_id TEXT NOT NULL REFERENCES findings(id) ON DELETE CASCADE,
      action TEXT NOT NULL CHECK (action IN ('accept','dismiss','flag_for_discussion')),
      note TEXT,
      reviewer TEXT NOT NULL DEFAULT 'local',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS eval_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      baseline_run_id TEXT NOT NULL REFERENCES runs(id),
      advanced_run_id TEXT NOT NULL REFERENCES runs(id),
      case_id TEXT NOT NULL,
      metric_name TEXT NOT NULL,
      baseline_value REAL,
      advanced_value REAL,
      delta REAL
    );

    CREATE INDEX IF NOT EXISTS idx_events_run_id ON events(run_id);
    CREATE INDEX IF NOT EXISTS idx_events_run_sequence ON events(run_id, sequence);
    CREATE INDEX IF NOT EXISTS idx_findings_run_id ON findings(run_id);
    CREATE INDEX IF NOT EXISTS idx_findings_verification ON findings(run_id, verification_state);
    CREATE INDEX IF NOT EXISTS idx_traced_steps_finding ON traced_steps(finding_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_finding ON reviews(finding_id);
    CREATE INDEX IF NOT EXISTS idx_phases_run_id ON phases(run_id);
  `);
}
