import { getDb } from '../database/connection.js';
import { deleteCourseById, findCourseById } from '../models/courseModel.js';
import { asyncHandler, httpError } from '../utils/errors.js';
import { assertEnum, asPositiveInteger, requireFields, trimText } from '../utils/validation.js';
import { recalculateCourseProgress } from '../services/progressService.js';

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
const STATUSES = ['Open', 'Closed', 'Draft'];

function canManageCourse(user, course) {
  return ['admin', 'coordinator'].includes(user.role) || (user.role === 'instructor' && course.instructor_id === user.id);
}

export const listCourses = asyncHandler((req, res) => {
  const db = getDb();
  const {
    search,
    category,
    difficultyLevel,
    enrollmentStatus,
    studentId,
    progress,
    page = '1',
    limit = '9'
  } = req.query;
  const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 9));
  const offset = (pageNumber - 1) * pageSize;
  const clauses = [];
  const params = [];

  if (search) {
    const term = `%${trimText(search).toLowerCase()}%`;
    clauses.push('(LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? OR LOWER(c.category) LIKE ?)');
    params.push(term, term, term);
  }

  if (category) {
    clauses.push('c.category = ?');
    params.push(category);
  }

  if (difficultyLevel) {
    clauses.push('c.difficulty_level = ?');
    params.push(difficultyLevel);
  }

  if (enrollmentStatus) {
    clauses.push('c.enrollment_status = ?');
    params.push(enrollmentStatus);
  }

  if (studentId && progress) {
    clauses.push(
      progress === 'completed'
        ? 'EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.student_id = ? AND e.progress_percentage = 100)'
        : progress === 'in-progress'
          ? 'EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.student_id = ? AND e.progress_percentage BETWEEN 1 AND 99)'
          : 'NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.student_id = ? AND e.progress_percentage > 0)'
    );
    params.push(Number(studentId));
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS count FROM courses c ${where}`).get(...params).count;
  const data = db
    .prepare(
      `SELECT c.id,
              c.title,
              c.description,
              c.category,
              c.duration,
              c.difficulty_level,
              c.enrollment_status,
              c.instructor_id,
              c.created_at,
              u.name AS instructor_name,
              COUNT(DISTINCT e.id) AS enrollment_count,
              COUNT(DISTINCT l.id) AS lesson_count,
              COUNT(DISTINCT a.id) AS assignment_count,
              COALESCE(ROUND(AVG(e.progress_percentage)), 0) AS average_completion
       FROM courses c
       JOIN users u ON u.id = c.instructor_id
       LEFT JOIN enrollments e ON e.course_id = c.id
       LEFT JOIN lessons l ON l.course_id = c.id
       LEFT JOIN assignments a ON a.course_id = c.id
       ${where}
       GROUP BY c.id
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, offset)
    .map((course) => {
      if (!studentId) {
        return course;
      }

      const viewerEnrollment = db
        .prepare(
          `SELECT id, progress_percentage, completion_status
           FROM enrollments
           WHERE student_id = ? AND course_id = ?`
        )
        .get(Number(studentId), course.id);

      return { ...course, viewer_enrollment: viewerEnrollment || null };
    });

  res.json({
    data,
    meta: {
      page: pageNumber,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      categories: db.prepare('SELECT DISTINCT category FROM courses ORDER BY category').all().map((row) => row.category),
      difficulties: DIFFICULTIES,
      statuses: STATUSES
    }
  });
});

export const getCourse = asyncHandler((req, res) => {
  const id = asPositiveInteger('id', req.params.id);
  const course = findCourseById(id);

  if (!course) {
    throw httpError(404, 'Course not found');
  }

  const db = getDb();
  res.json({
    data: {
      ...course,
      lessons: db.prepare('SELECT * FROM lessons WHERE course_id = ? ORDER BY id').all(id),
      assignments: db.prepare('SELECT * FROM assignments WHERE course_id = ? ORDER BY deadline').all(id)
    }
  });
});

export const createCourse = asyncHandler((req, res) => {
  requireFields(req.body, ['title', 'description', 'category', 'duration', 'difficultyLevel', 'enrollmentStatus']);

  const db = getDb();
  const difficultyLevel = trimText(req.body.difficultyLevel);
  const enrollmentStatus = trimText(req.body.enrollmentStatus);
  assertEnum('difficultyLevel', difficultyLevel, DIFFICULTIES);
  assertEnum('enrollmentStatus', enrollmentStatus, STATUSES);

  const instructorId =
    req.user.role === 'instructor'
      ? req.user.id
      : asPositiveInteger('instructorId', req.body.instructorId);
  const instructor = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'instructor'").get(instructorId);

  if (!instructor) {
    throw httpError(400, 'instructorId must reference an instructor user');
  }

  const result = db
    .prepare(
      `INSERT INTO courses
        (title, description, category, duration, difficulty_level, enrollment_status, instructor_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      trimText(req.body.title),
      trimText(req.body.description),
      trimText(req.body.category),
      asPositiveInteger('duration', req.body.duration),
      difficultyLevel,
      enrollmentStatus,
      instructorId
    );

  res.status(201).json({ data: findCourseById(result.lastInsertRowid), message: 'Course created successfully' });
});

export const updateCourse = asyncHandler((req, res) => {
  const id = asPositiveInteger('id', req.params.id);
  const course = findCourseById(id);

  if (!course) {
    throw httpError(404, 'Course not found');
  }

  if (!canManageCourse(req.user, course)) {
    throw httpError(403, 'You can only edit courses you manage');
  }

  const payload = {
    title: trimText(req.body.title ?? course.title),
    description: trimText(req.body.description ?? course.description),
    category: trimText(req.body.category ?? course.category),
    duration: asPositiveInteger('duration', req.body.duration ?? course.duration),
    difficultyLevel: trimText(req.body.difficultyLevel ?? course.difficulty_level),
    enrollmentStatus: trimText(req.body.enrollmentStatus ?? course.enrollment_status)
  };

  assertEnum('difficultyLevel', payload.difficultyLevel, DIFFICULTIES);
  assertEnum('enrollmentStatus', payload.enrollmentStatus, STATUSES);

  getDb()
    .prepare(
      `UPDATE courses
       SET title = ?,
           description = ?,
           category = ?,
           duration = ?,
           difficulty_level = ?,
           enrollment_status = ?
       WHERE id = ?`
    )
    .run(
      payload.title,
      payload.description,
      payload.category,
      payload.duration,
      payload.difficultyLevel,
      payload.enrollmentStatus,
      id
    );

  res.json({ data: findCourseById(id), message: 'Course updated successfully' });
});

export const deleteCourse = asyncHandler((req, res) => {
  const id = asPositiveInteger('id', req.params.id);
  const course = findCourseById(id);

  if (!course) {
    throw httpError(404, 'Course not found');
  }

  if (!canManageCourse(req.user, course)) {
    throw httpError(403, 'You can only delete courses you manage');
  }

  deleteCourseById(id);
  res.json({ message: 'Course deleted successfully' });
});

export const canManageCourseForRequest = canManageCourse;
export { recalculateCourseProgress };

