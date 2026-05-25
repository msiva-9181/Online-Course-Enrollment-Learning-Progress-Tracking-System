import bcrypt from 'bcryptjs';
import { getDb, rebuildSchema } from './database/connection.js';
import { recalculateEnrollment } from './services/progressService.js';

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

export async function seedIfEmpty() {
  const db = getDb();
  const userColumns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get();

  if (row.count === 0 || !userColumns.includes('password')) {
    await resetAndSeed();
  }
}

export async function resetAndSeed() {
  rebuildSchema();
  const db = getDb();
  const password = await bcrypt.hash('Password123!', 12);

  const insertUser = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)');
  const users = {
    ada: insertUser.run('Ada Student', 'ada@student.demo', password, 'student').lastInsertRowid,
    marcus: insertUser.run('Marcus Student', 'marcus@student.demo', password, 'student').lastInsertRowid,
    priya: insertUser.run('Priya Student', 'priya@student.demo', password, 'student').lastInsertRowid,
    noah: insertUser.run('Noah Instructor', 'noah@academy.demo', password, 'instructor').lastInsertRowid,
    lena: insertUser.run('Lena Instructor', 'lena@academy.demo', password, 'instructor').lastInsertRowid,
    omar: insertUser.run('Omar Coordinator', 'omar@academy.demo', password, 'coordinator').lastInsertRowid,
    iris: insertUser.run('Iris Admin', 'iris@academy.demo', password, 'admin').lastInsertRowid
  };

  const insertCourse = db.prepare(
    `INSERT INTO courses
      (title, description, category, duration, difficulty_level, enrollment_status, instructor_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const courses = {
    react: insertCourse.run(
      'React Fundamentals',
      'Build component-driven interfaces, manage state, and ship accessible learning apps.',
      'Web Development',
      24,
      'Beginner',
      'Open',
      users.noah
    ).lastInsertRowid,
    node: insertCourse.run(
      'Node API Engineering',
      'Design reliable Express APIs with validation, persistence, and production-ready errors.',
      'Backend',
      30,
      'Intermediate',
      'Open',
      users.lena
    ).lastInsertRowid,
    analytics: insertCourse.run(
      'Learning Analytics with SQL',
      'Use SQL queries and dashboards to turn learner activity into useful performance insights.',
      'Data',
      18,
      'Intermediate',
      'Open',
      users.noah
    ).lastInsertRowid,
    security: insertCourse.run(
      'Secure Web Delivery',
      'Harden authentication flows, API access, and deployment configuration.',
      'Security',
      20,
      'Advanced',
      'Closed',
      users.lena
    ).lastInsertRowid
  };

  const insertLesson = db.prepare('INSERT INTO lessons (course_id, title, content, resource_url) VALUES (?, ?, ?, ?)');
  insertLesson.run(courses.react, 'JSX and Component Boundaries', 'Create small interface components and compose them into screens.', 'https://react.dev/learn');
  insertLesson.run(courses.react, 'State and Forms', 'Capture user input and keep UI state aligned with server data.', 'https://react.dev/reference/react/useState');
  insertLesson.run(courses.react, 'Effects and API Calls', 'Load remote data and handle loading, error, and empty states.', 'https://react.dev/reference/react/useEffect');
  insertLesson.run(courses.node, 'Express Route Design', 'Map platform actions into predictable REST endpoints.', 'https://expressjs.com/en/guide/routing.html');
  insertLesson.run(courses.node, 'Validation and Error Contracts', 'Return clear HTTP status codes and useful validation details.', 'https://expressjs.com/en/guide/error-handling.html');
  insertLesson.run(courses.node, 'SQLite Persistence', 'Model course, enrollment, progress, and assignment relationships.', 'https://www.sqlite.org/docs.html');
  insertLesson.run(courses.analytics, 'Progress Metrics', 'Calculate completion rates, assignment averages, and learner activity.', 'https://www.sqlite.org/lang_aggfunc.html');
  insertLesson.run(courses.analytics, 'Report Exports', 'Prepare CSV exports for coordinators and administrators.', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Basics_of_HTTP/MIME_types');
  insertLesson.run(courses.security, 'Role-Based Access', 'Separate student, instructor, coordinator, and admin capabilities.', 'https://owasp.org/www-project-top-ten/');

  const insertAssignment = db.prepare(
    'INSERT INTO assignments (course_id, title, description, deadline, total_marks) VALUES (?, ?, ?, ?, ?)'
  );
  const assignments = {
    reactProject: insertAssignment.run(courses.react, 'Component Library Mini Project', 'Create reusable cards, badges, and form controls.', daysFromNow(10), 100).lastInsertRowid,
    reactApi: insertAssignment.run(courses.react, 'API-Driven Course View', 'Render courses from the backend and show loading and error states.', daysFromNow(14), 100).lastInsertRowid,
    nodeRoutes: insertAssignment.run(courses.node, 'Course API Contract', 'Implement routes for courses, enrollments, lessons, and submissions.', daysFromNow(8), 100).lastInsertRowid,
    analyticsReport: insertAssignment.run(courses.analytics, 'Progress Report Query', 'Write dashboard queries for completion and top performers.', daysFromNow(12), 100).lastInsertRowid
  };

  const insertEnrollment = db.prepare('INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)');
  const enrollments = {
    adaReact: insertEnrollment.run(users.ada, courses.react).lastInsertRowid,
    adaNode: insertEnrollment.run(users.ada, courses.node).lastInsertRowid,
    marcusReact: insertEnrollment.run(users.marcus, courses.react).lastInsertRowid,
    priyaAnalytics: insertEnrollment.run(users.priya, courses.analytics).lastInsertRowid
  };

  const reactLessons = db.prepare('SELECT id FROM lessons WHERE course_id = ? ORDER BY id').all(courses.react);
  const nodeLessons = db.prepare('SELECT id FROM lessons WHERE course_id = ? ORDER BY id').all(courses.node);
  const analyticsLessons = db.prepare('SELECT id FROM lessons WHERE course_id = ? ORDER BY id').all(courses.analytics);
  const markLesson = db.prepare('INSERT INTO lesson_progress (lesson_id, student_id, completed, completed_at) VALUES (?, ?, 1, CURRENT_TIMESTAMP)');

  reactLessons.forEach((lesson) => markLesson.run(lesson.id, users.ada));
  nodeLessons.slice(0, 1).forEach((lesson) => markLesson.run(lesson.id, users.ada));
  reactLessons.slice(0, 2).forEach((lesson) => markLesson.run(lesson.id, users.marcus));
  analyticsLessons.slice(0, 1).forEach((lesson) => markLesson.run(lesson.id, users.priya));

  const insertSubmission = db.prepare(
    `INSERT INTO assignment_submissions
      (assignment_id, student_id, submission_text, obtained_marks)
     VALUES (?, ?, ?, ?)`
  );
  insertSubmission.run(assignments.reactProject, users.ada, 'A polished reusable UI kit with accessible form controls and status badges.', 92);
  insertSubmission.run(assignments.reactApi, users.ada, 'The course page fetches from the API, handles errors, and paginates results.', 88);
  insertSubmission.run(assignments.reactProject, users.marcus, 'Reusable cards and filters are complete with clear loading states.', 81);
  insertSubmission.run(assignments.analyticsReport, users.priya, 'Dashboard report query includes active learners, completion rates, and top performers.', 94);

  Object.values(enrollments).forEach((enrollmentId) => recalculateEnrollment(enrollmentId));

  db.prepare('INSERT INTO notifications (user_id, message, type) VALUES (?, ?, ?)').run(users.ada, 'You are enrolled in React Fundamentals.', 'enrollment');
  db.prepare('INSERT INTO notifications (user_id, message, type) VALUES (?, ?, ?)').run(users.marcus, 'Your Component Library Mini Project score was updated.', 'assignment');

  return { users, courses, assignments, enrollments };
}
