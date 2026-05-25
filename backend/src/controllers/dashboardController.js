import { getDb } from '../database/connection.js';
import { asyncHandler } from '../utils/errors.js';

export const getSummary = asyncHandler((req, res) => {
  const db = getDb();
  const totalStudents = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'student'").get().count;
  const totalInstructors = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'instructor'").get().count;
  const totalEnrollments = db.prepare('SELECT COUNT(*) AS count FROM enrollments').get().count;
  const activeLearners = db.prepare("SELECT COUNT(DISTINCT student_id) AS count FROM enrollments WHERE completion_status = 'active'").get().count;
  const completed = db.prepare("SELECT COUNT(*) AS count FROM enrollments WHERE completion_status = 'completed'").get().count;
  const assignmentStats = db
    .prepare(
      `SELECT COUNT(a.id) AS total_assignments,
              COUNT(s.id) AS total_submissions,
              COALESCE(ROUND(AVG(CAST(s.obtained_marks AS REAL) / a.total_marks * 100)), 0) AS average_score
       FROM assignments a
       LEFT JOIN assignment_submissions s ON s.assignment_id = a.id`
    )
    .get();

  res.json({
    data: {
      totalStudents,
      totalInstructors,
      totalEnrollments,
      activeLearners,
      completionRate: totalEnrollments ? Math.round((completed / totalEnrollments) * 100) : 0,
      recentEnrollments: recentEnrollments(),
      assignmentStats,
      topStudents: topStudents(),
      courseCompletion: courseCompletion()
    }
  });
});

export const getTopStudents = asyncHandler((req, res) => {
  res.json({ data: topStudents() });
});

export const getCourseCompletion = asyncHandler((req, res) => {
  res.json({ data: courseCompletion() });
});

function topStudents() {
  return getDb()
    .prepare(
      `SELECT u.id,
              u.name,
              u.email,
              COALESCE(ROUND(AVG(e.progress_percentage)), 0) AS average_progress,
              COALESCE(ROUND(AVG(CAST(s.obtained_marks AS REAL) / a.total_marks * 100)), 0) AS average_score,
              COUNT(DISTINCT e.id) AS enrolled_courses
       FROM users u
       JOIN enrollments e ON e.student_id = u.id
       LEFT JOIN assignment_submissions s ON s.student_id = u.id
       LEFT JOIN assignments a ON a.id = s.assignment_id
       WHERE u.role = 'student'
       GROUP BY u.id
       ORDER BY average_score DESC, average_progress DESC
       LIMIT 8`
    )
    .all();
}

function courseCompletion() {
  return getDb()
    .prepare(
      `SELECT c.id,
              c.title,
              c.category,
              COUNT(e.id) AS enrollments,
              COALESCE(ROUND(AVG(e.progress_percentage)), 0) AS average_completion
       FROM courses c
       LEFT JOIN enrollments e ON e.course_id = c.id
       GROUP BY c.id
       ORDER BY average_completion DESC, enrollments DESC`
    )
    .all();
}

function recentEnrollments() {
  return getDb()
    .prepare(
      `SELECT e.id,
              e.enrollment_date,
              e.progress_percentage,
              s.name AS student_name,
              c.title AS course_title
       FROM enrollments e
       JOIN users s ON s.id = e.student_id
       JOIN courses c ON c.id = e.course_id
       ORDER BY e.enrollment_date DESC
       LIMIT 8`
    )
    .all();
}

