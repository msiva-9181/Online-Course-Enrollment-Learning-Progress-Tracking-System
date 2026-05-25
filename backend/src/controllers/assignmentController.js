import { getDb } from '../database/connection.js';
import { findCourseById } from '../models/courseModel.js';
import { canManageCourseForRequest } from './courseController.js';
import { asyncHandler, httpError } from '../utils/errors.js';
import { asOptionalPositiveInteger, asPositiveInteger, assertFutureDate, requireFields, trimText } from '../utils/validation.js';
import {
  calculateAutomaticMarks,
  createNotification,
  recalculateCourseProgress,
  recalculateEnrollment
} from '../services/progressService.js';

export const createAssignment = asyncHandler((req, res) => {
  requireFields(req.body, ['courseId', 'title', 'description', 'deadline']);

  const db = getDb();
  const courseId = asPositiveInteger('courseId', req.body.courseId);
  const course = findCourseById(courseId);

  if (!course) {
    throw httpError(404, 'Course not found');
  }

  if (!canManageCourseForRequest(req.user, course)) {
    throw httpError(403, 'You can only add assignments to courses you manage');
  }

  const result = db
    .prepare(
      `INSERT INTO assignments (course_id, title, description, deadline, total_marks)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(
      courseId,
      trimText(req.body.title),
      trimText(req.body.description),
      assertFutureDate('deadline', req.body.deadline),
      asOptionalPositiveInteger('totalMarks', req.body.totalMarks, 100)
    );

  recalculateCourseProgress(courseId);
  res.status(201).json({
    data: db.prepare('SELECT * FROM assignments WHERE id = ?').get(result.lastInsertRowid),
    message: 'Assignment created successfully'
  });
});

export const submitAssignment = asyncHandler((req, res) => {
  requireFields(req.body, ['assignmentId', 'submissionText']);

  const db = getDb();
  const assignmentId = asPositiveInteger('assignmentId', req.body.assignmentId);
  const assignment = db.prepare('SELECT * FROM assignments WHERE id = ?').get(assignmentId);

  if (!assignment) {
    throw httpError(404, 'Assignment not found');
  }

  const studentId = req.user.role === 'student' ? req.user.id : asPositiveInteger('studentId', req.body.studentId);
  const enrollment = db
    .prepare('SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?')
    .get(studentId, assignment.course_id);

  if (!enrollment) {
    throw httpError(409, 'Student must be enrolled before submitting assignments');
  }

  const submissionText = trimText(req.body.submissionText);

  if (submissionText.length < 20) {
    throw httpError(400, 'Submission text must be at least 20 characters');
  }

  const existing = db
    .prepare('SELECT * FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?')
    .get(assignmentId, studentId);
  const deadlineClosed = new Date(assignment.deadline).getTime() < Date.now();

  if (deadlineClosed) {
    throw httpError(409, existing ? 'Duplicate submissions are closed after the deadline' : 'Assignment deadline is closed');
  }

  const obtainedMarks = calculateAutomaticMarks(submissionText, assignment.total_marks);

  if (existing) {
    db.prepare(
      `UPDATE assignment_submissions
       SET submission_text = ?,
           obtained_marks = ?,
           submitted_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(submissionText, obtainedMarks, existing.id);
  } else {
    db.prepare(
      `INSERT INTO assignment_submissions (assignment_id, student_id, submission_text, obtained_marks)
       VALUES (?, ?, ?, ?)`
    ).run(assignmentId, studentId, submissionText, obtainedMarks);
  }

  createNotification(studentId, `${assignment.title} submitted with ${obtainedMarks}/${assignment.total_marks}.`, 'assignment');
  res.status(existing ? 200 : 201).json({
    data: {
      submission: db
        .prepare('SELECT * FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?')
        .get(assignmentId, studentId),
      progress: recalculateEnrollment(enrollment.id)
    },
    message: existing ? 'Assignment submission updated' : 'Assignment submitted successfully'
  });
});

