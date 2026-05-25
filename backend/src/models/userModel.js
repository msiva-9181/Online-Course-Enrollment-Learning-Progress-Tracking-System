import { getDb } from '../database/connection.js';

export function createUser({ name, email, password, role }) {
  const result = getDb()
    .prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
    .run(name, email, password, role);

  return findUserById(result.lastInsertRowid);
}

export function findUserByEmail(email) {
  return getDb().prepare('SELECT * FROM users WHERE email = ?').get(email);
}

export function findUserById(id) {
  return getDb()
    .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
    .get(id);
}

export function listUsers(role = undefined) {
  if (role) {
    return getDb()
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE role = ? ORDER BY name')
      .all(role);
  }

  return getDb()
    .prepare('SELECT id, name, email, role, created_at FROM users ORDER BY role, name')
    .all();
}

