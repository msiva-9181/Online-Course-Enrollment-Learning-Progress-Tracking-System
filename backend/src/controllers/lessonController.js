import { getDb } from '../database/connection.js';
import { findCourseById } from '../models/courseModel.js';
import { canManageCourseForRequest } from './courseController.js';
import { asyncHandler, httpError } from '../utils/errors.js';
import { asPositiveInteger, requireFields, trimText } from '../utils/validation.js';
import { recalculateCourseProgress, recalculateEnrollment } from '../services/progressService.js';

export const createLesson = asyncHandler((req, res) => {
  requireFields(req.body, ['courseId', 'title', 'content']);

  const db = getDb();
  const courseId = asPositiveInteger('courseId', req.body.courseId);
  const course = findCourseById(courseId);

  if (!course) {
    throw httpError(404, 'Course not found');
  }

  if (!canManageCourseForRequest(req.user, course)) {
    throw httpError(403, 'You can only add lessons to courses you manage');
  }

  const result = db
    .prepare('INSERT INTO lessons (course_id, title, content, resource_url) VALUES (?, ?, ?, ?)')
    .run(courseId, trimText(req.body.title), trimText(req.body.content), trimText(req.body.resourceUrl));

  recalculateCourseProgress(courseId);
  res.status(201).json({
    data: db.prepare('SELECT * FROM lessons WHERE id = ?').get(result.lastInsertRowid),
    message: 'Lesson created successfully'
  });
});

export const getLessonsByCourse = asyncHandler((req, res) => {
  const courseId = asPositiveInteger('courseId', req.params.courseId);
  const rows = getDb().prepare('SELECT * FROM lessons WHERE course_id = ? ORDER BY id').all(courseId);
  res.json({ data: rows });
});

export const completeLesson = asyncHandler((req, res) => {
  const db = getDb();
  const lessonId = asPositiveInteger('lessonId', req.params.lessonId);
  const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId);

  if (!lesson) {
    throw httpError(404, 'Lesson not found');
  }

  const studentId = req.user.role === 'student' ? req.user.id : asPositiveInteger('studentId', req.body.studentId);
  const enrollment = db
    .prepare('SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?')
    .get(studentId, lesson.course_id);

  if (!enrollment) {
    throw httpError(409, 'Student must be enrolled before marking lessons complete');
  }

  db.prepare(
    `INSERT INTO lesson_progress (lesson_id, student_id, completed, completed_at)
     VALUES (?, ?, 1, CURRENT_TIMESTAMP)
     ON CONFLICT(lesson_id, student_id) DO UPDATE SET completed = 1, completed_at = CURRENT_TIMESTAMP`
  ).run(lessonId, studentId);

  res.json({ data: recalculateEnrollment(enrollment.id), message: 'Lesson marked complete' });
});
