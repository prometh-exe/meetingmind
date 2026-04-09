/**
 * SQLite database service using better-sqlite3.
 * Stores meetings with their full JSON reports.
 */

const Database = require('better-sqlite3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, '..', 'data', 'meetings.db');

let db;

function getDb() {
  if (!db) {
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    db.exec(`
      CREATE TABLE IF NOT EXISTS meetings (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL DEFAULT 'Untitled Meeting',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        report TEXT NOT NULL DEFAULT '{}'
      );
    `);
  }
  return db;
}

/**
 * Save a meeting report.
 * @param {string} title
 * @param {object} report - Full MeetingIntelligenceReport object
 * @returns {{ id: string, title: string, created_at: string }}
 */
function saveMeeting(title, report) {
  const conn = getDb();
  const id = uuidv4();
  const created_at = new Date().toISOString();

  conn.prepare(`
    INSERT INTO meetings (id, title, created_at, report)
    VALUES (?, ?, ?, ?)
  `).run(id, title, created_at, JSON.stringify(report));

  return { id, title, created_at };
}

/**
 * Get all meetings (list view — no full report body).
 * @returns {Array<{ id, title, created_at }>}
 */
function listMeetings() {
  const conn = getDb();
  return conn.prepare(`
    SELECT id, title, created_at FROM meetings ORDER BY created_at DESC
  `).all();
}

/**
 * Get a single meeting by ID, with full report.
 * @param {string} id
 * @returns {{ id, title, created_at, report: object } | null}
 */
function getMeeting(id) {
  const conn = getDb();
  const row = conn.prepare(`SELECT * FROM meetings WHERE id = ?`).get(id);
  if (!row) return null;
  return { ...row, report: JSON.parse(row.report) };
}

/**
 * Patch a meeting's report (shallow merge into report JSON).
 * @param {string} id
 * @param {object} patch
 * @returns {{ id, title, created_at, report: object } | null}
 */
function patchMeeting(id, patch) {
  const conn = getDb();
  const existing = getMeeting(id);
  if (!existing) return null;

  const updated = { ...existing.report, ...patch };
  conn.prepare(`UPDATE meetings SET report = ? WHERE id = ?`)
    .run(JSON.stringify(updated), id);

  return { ...existing, report: updated };
}

/**
 * Close the database connection gracefully.
 */
function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = { saveMeeting, listMeetings, getMeeting, patchMeeting, closeDb };
