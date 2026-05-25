import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.resolve(__dirname, '..', 'data');

const configuredDbFile = process.env.DB_FILE;
export const dbPath = configuredDbFile
  ? path.resolve(process.cwd(), configuredDbFile)
  : path.join(defaultDataDir, 'learning_platform.sqlite');

let database;

export function getDb() {
  if (!database) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    database = new DatabaseSync(dbPath);
    database.exec('PRAGMA foreign_keys = ON;');
    resetIncompatibleSchema(database);
    initializeSchema(database);
  }

  return database;
}

export function closeDb() {
  if (database) {
    database.close();
    database = undefined;
  }
}

function initializeSchema(db) {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  db.exec(fs.readFileSync(schemaPath, 'utf8'));
}

function resetIncompatibleSchema(db) {
  if (isSchemaCompatible(db)) {
    return;
  }

  backupDatabaseFile();
  dropApplicationTables(db);
}

function isSchemaCompatible(db) {
  const tableNames = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((table) => table.name);

  if (tableNames.length === 0) {
    return true;
  }

  const requiredColumnsByTable = {
    users: ['password'],
    courses: ['duration'],
    enrollments: ['progress_percentage', 'completion_status'],
    lesson_progress: ['student_id', 'completed'],
    assignments: ['deadline', 'total_marks'],
    assignment_submissions: ['submission_text', 'obtained_marks']
  };

  return Object.entries(requiredColumnsByTable).every(([tableName, requiredColumns]) => {
    if (!tableNames.includes(tableName)) {
      return true;
    }

    const columns = db.prepare(`PRAGMA table_info(${tableName})`).all().map((column) => column.name);
    return requiredColumns.every((column) => columns.includes(column));
  });
}

function backupDatabaseFile() {
  if (!fs.existsSync(dbPath)) {
    return;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `${dbPath}.backup-${timestamp}`;
  fs.copyFileSync(dbPath, backupPath);
  console.warn(`Existing SQLite schema is outdated. Backed it up to ${backupPath} and rebuilt the local database.`);
}

function dropApplicationTables(db) {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS notifications;
    DROP TABLE IF EXISTS certificates;
    DROP TABLE IF EXISTS assignment_submissions;
    DROP TABLE IF EXISTS assignments;
    DROP TABLE IF EXISTS lesson_progress;
    DROP TABLE IF EXISTS enrollments;
    DROP TABLE IF EXISTS lessons;
    DROP TABLE IF EXISTS courses;
    DROP TABLE IF EXISTS users;
    PRAGMA foreign_keys = ON;
  `);
}

export function rebuildSchema() {
  const db = getDb();
  dropApplicationTables(db);
  initializeSchema(db);
}
