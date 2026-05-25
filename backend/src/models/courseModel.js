import { getDb } from '../database/connection.js';

export function findCourseById(id) {
  return getDb()
    .prepare(
      `SELECT c.*, u.name AS instructor_name
       FROM courses c
       JOIN users u ON u.id = c.instructor_id
       WHERE c.id = ?`
    )
    .get(id);
}

export function deleteCourseById(id) {
  return getDb().prepare('DELETE FROM courses WHERE id = ?').run(id);
}

