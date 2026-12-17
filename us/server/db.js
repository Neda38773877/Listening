import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(import.meta.dirname, '..', 'data'));
export const PHOTO_DIR = path.join(DATA_DIR, 'photos');
fs.mkdirSync(PHOTO_DIR, { recursive: true, mode: 0o700 });

export const db = new DatabaseSync(path.join(DATA_DIR, 'us.db'));
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS couples (
  id          INTEGER PRIMARY KEY,
  invite_code TEXT UNIQUE NOT NULL,
  tz          TEXT NOT NULL,            -- the zone that defines "today's question" for both partners
  start_date  TEXT NOT NULL,            -- first question day (YYYY-MM-DD in couple tz)
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name           TEXT NOT NULL,
  pass_hash      TEXT NOT NULL,
  lang           TEXT NOT NULL DEFAULT 'en' CHECK (lang IN ('en','fa','sr')),
  tz             TEXT NOT NULL DEFAULT 'UTC',
  notify_enabled INTEGER NOT NULL DEFAULT 1,
  notify_time    TEXT NOT NULL DEFAULT '20:00',
  couple_id      INTEGER REFERENCES couples(id),
  created_at     INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS push_subs (
  id       INTEGER PRIMARY KEY,
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  data     TEXT NOT NULL
);

-- One row per person per day. skipped=1 means "not today" (no penalty, nothing is revealed).
CREATE TABLE IF NOT EXISTS answers (
  id         INTEGER PRIMARY KEY,
  couple_id  INTEGER NOT NULL REFERENCES couples(id),
  user_id    INTEGER NOT NULL REFERENCES users(id),
  qdate      TEXT NOT NULL,
  qid        TEXT NOT NULL,
  text       TEXT NOT NULL DEFAULT '',
  skipped    INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  UNIQUE (couple_id, user_id, qdate)
);

-- A heart sent by user_id on the couple's answers of that day.
CREATE TABLE IF NOT EXISTS reactions (
  couple_id  INTEGER NOT NULL,
  qdate      TEXT NOT NULL,
  user_id    INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (couple_id, qdate, user_id)
);

CREATE TABLE IF NOT EXISTS memories (
  id         INTEGER PRIMARY KEY,
  couple_id  INTEGER NOT NULL REFERENCES couples(id),
  user_id    INTEGER NOT NULL REFERENCES users(id),
  title      TEXT NOT NULL DEFAULT '',
  body       TEXT NOT NULL DEFAULT '',
  mdate      TEXT,
  photo      TEXT,
  created_at INTEGER NOT NULL
);

-- Shared dreams: five-year goals, experiences to live together, things to have. Visible to both from the start.
CREATE TABLE IF NOT EXISTS goals (
  id         INTEGER PRIMARY KEY,
  couple_id  INTEGER NOT NULL REFERENCES couples(id),
  user_id    INTEGER NOT NULL REFERENCES users(id),
  kind       TEXT NOT NULL CHECK (kind IN ('goal','exp','have')),
  text       TEXT NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

-- Evening check-in. PRIVATE to its author; the partner only ever sees rows with shared=1.
CREATE TABLE IF NOT EXISTS checkins (
  couple_id  INTEGER NOT NULL REFERENCES couples(id),
  user_id    INTEGER NOT NULL REFERENCES users(id),
  qdate      TEXT NOT NULL,
  mood       TEXT NOT NULL,
  unsaid     TEXT NOT NULL,
  needs      TEXT NOT NULL,   -- JSON array
  note       TEXT NOT NULL DEFAULT '',
  shared     INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, qdate)
);

-- Primary key = the duplicate-notification guard: a (user, kind, day) pair can be claimed once.
CREATE TABLE IF NOT EXISTS notif_log (
  user_id    INTEGER NOT NULL,
  kind       TEXT NOT NULL,
  day_key    TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, day_key)
);
`);

export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}
