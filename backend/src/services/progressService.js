import { getDb } from '../database/connection.js';
import { httpError } from '../utils/errors.js';

export function createNotification(userId, message, type = 'system') {
  getDb()
    .prepare('INSERT INTO notifications (user_id, message, type) VALUES (?, ?, ?)')
    .run(userId, message, type);
}

export function recalculateCourseProgress(courseId) {
  return getDb()
    .prepare('SELECT id FROM enrollments WHERE course_id = ?')
    .all(courseId)
    .map((enrollment) => recalculateEnrollment(enrollment.id));
}

export function recalculateEnrollment(enrollmentId) {
  const db = getDb();
  const enrollment = db
    .prepare(
      `SELECT e.*, c.title AS course_title
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       WHERE e.id = ?`
    )
    .get(enrollmentId);

  if (!enrollment) {
    throw httpError(404, 'Enrollment not found');
  }

  const lessonStats = db
    .prepare(
      `SELECT COUNT(l.id) AS total_lessons,
              COALESCE(SUM(CASE WHEN lp.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_lessons
       FROM lessons l
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.id AND lp.student_id = ?
       WHERE l.course_id = ?`
    )
    .get(enrollment.student_id, enrollment.course_id);

  const assignmentStats = db
    .prepare(
      `SELECT COUNT(a.id) AS total_assignments,
              COUNT(s.id) AS submitted_assignments,
              COALESCE(SUM(s.obtained_marks), 0) AS marks_obtained,
              COALESCE(SUM(CASE WHEN s.id IS NOT NULL THEN a.total_marks ELSE 0 END), 0) AS marks_available
       FROM assignments a
       LEFT JOIN assignment_submissions s
         ON s.assignment_id = a.id AND s.student_id = ?
       WHERE a.course_id = ?`
    )
    .get(enrollment.student_id, enrollment.course_id);

  const totalItems = lessonStats.total_lessons + assignmentStats.total_assignments;
  const completedItems = lessonStats.completed_lessons + assignmentStats.submitted_assignments;
  const progressPercentage = totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);
  const completionStatus = progressPercentage === 100 ? 'completed' : enrollment.completion_status === 'dropped' ? 'dropped' : 'active';
  const averageScore =
    assignmentStats.marks_available === 0
      ? 0
      : Math.round((assignmentStats.marks_obtained / assignmentStats.marks_available) * 100);

  db.prepare(
    `UPDATE enrollments
     SET progress_percentage = ?,
         completion_status = ?
     WHERE id = ?`
  ).run(progressPercentage, completionStatus, enrollment.id);

  let certificate = db
    .prepare('SELECT * FROM certificates WHERE student_id = ? AND course_id = ?')
    .get(enrollment.student_id, enrollment.course_id);

  if (progressPercentage === 100 && !certificate) {
    const certificateUrl = `/api/certificates/${enrollment.student_id}?courseId=${enrollment.course_id}`;
    db.prepare(
      'INSERT INTO certificates (student_id, course_id, certificate_url) VALUES (?, ?, ?)'
    ).run(enrollment.student_id, enrollment.course_id, certificateUrl);
    certificate = db
      .prepare('SELECT * FROM certificates WHERE student_id = ? AND course_id = ?')
      .get(enrollment.student_id, enrollment.course_id);
    createNotification(
      enrollment.student_id,
      `Certificate generated for ${enrollment.course_title}.`,
      'certificate'
    );
  }

  return {
    enrollmentId: enrollment.id,
    studentId: enrollment.student_id,
    courseId: enrollment.course_id,
    progressPercentage,
    averageScore,
    completionStatus,
    certificate
  };
}

export function getStudentProgress(studentId) {
  const db = getDb();
  const student = db
    .prepare("SELECT id, name, email, role FROM users WHERE id = ? AND role = 'student'")
    .get(studentId);

  if (!student) {
    throw httpError(404, 'Student not found');
  }

  const courses = db
    .prepare(
      `SELECT e.id AS enrollment_id,
              e.enrollment_date,
              e.progress_percentage,
              e.completion_status,
              c.id AS course_id,
              c.title,
              c.category,
              c.difficulty_level,
              c.duration,
              u.name AS instructor_name,
              cert.id AS certificate_id,
              cert.certificate_url,
              cert.issued_at
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       JOIN users u ON u.id = c.instructor_id
       LEFT JOIN certificates cert ON cert.student_id = e.student_id AND cert.course_id = e.course_id
       WHERE e.student_id = ?
       ORDER BY e.enrollment_date DESC`
    )
    .all(studentId)
    .map((course) => ({
      ...course,
      lessons: db
        .prepare(
          `SELECT l.id,
                  l.title,
                  l.content,
                  l.resource_url,
                  COALESCE(lp.completed, 0) AS completed
           FROM lessons l
           LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = ?
           WHERE l.course_id = ?
           ORDER BY l.id`
        )
        .all(studentId, course.course_id),
      assignments: db
        .prepare(
          `SELECT a.id,
                  a.title,
                  a.description,
                  a.deadline,
                  a.total_marks,
                  s.id AS submission_id,
                  s.obtained_marks,
                  s.submission_text,
                  s.submitted_at
           FROM assignments a
           LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
           WHERE a.course_id = ?
           ORDER BY a.deadline`
        )
        .all(studentId, course.course_id)
    }));

  return { student, courses };
}

export function calculateAutomaticMarks(submissionText, totalMarks) {
  const words = submissionText.trim().split(/\s+/).filter(Boolean).length;
  const ratio = Math.min(1, 0.55 + words / 160);
  return Math.min(totalMarks, Math.max(1, Math.round(totalMarks * ratio)));
}

