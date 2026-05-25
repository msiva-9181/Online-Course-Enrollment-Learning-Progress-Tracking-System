import { getDb } from '../database/connection.js';
import { requireStudentAccess } from '../middleware/authMiddleware.js';
import { asyncHandler, httpError } from '../utils/errors.js';
import { asPositiveInteger, requireFields } from '../utils/validation.js';
import { createNotification, getStudentProgress, recalculateEnrollment } from '../services/progressService.js';

export const createEnrollment = asyncHandler((req, res) => {
  requireFields(req.body, ['courseId']);

  const db = getDb();
  const courseId = asPositiveInteger('courseId', req.body.courseId);
  const studentId =
    req.user.role === 'student'
      ? req.user.id
      : asPositiveInteger('studentId', req.body.studentId);

  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  const student = db.prepare("SELECT id, name FROM users WHERE id = ? AND role = 'student'").get(studentId);

  if (!course) {
    throw httpError(404, 'Course not found');
  }

  if (!student) {
    throw httpError(400, 'studentId must reference a student user');
  }

  if (course.enrollment_status !== 'Open') {
    throw httpError(409, 'Enrollment is not open for this course');
  }

  const duplicate = db
    .prepare('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?')
    .get(studentId, courseId);

  if (duplicate) {
    throw httpError(409, 'Student is already enrolled in this course');
  }

  const result = db
    .prepare('INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)')
    .run(studentId, courseId);
  const progress = recalculateEnrollment(result.lastInsertRowid);
  createNotification(studentId, `Enrollment confirmed for ${course.title}.`, 'enrollment');

  res.status(201).json({ data: progress, message: 'Enrollment confirmed' });
});

export const getProgress = asyncHandler((req, res) => {
  const studentId = asPositiveInteger('studentId', req.params.studentId);
  requireStudentAccess(req.user, studentId);
  res.json({ data: getStudentProgress(studentId) });
});

export const listEnrollments = asyncHandler((req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT e.*,
              s.name AS student_name,
              c.title AS course_title
       FROM enrollments e
       JOIN users s ON s.id = e.student_id
       JOIN courses c ON c.id = e.course_id
       ORDER BY e.enrollment_date DESC`
    )
    .all();

  res.json({ data: rows });
});

