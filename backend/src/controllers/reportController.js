import { getDb } from '../database/connection.js';
import { asyncHandler } from '../utils/errors.js';

export const exportProgressReport = asyncHandler((req, res) => {
  const rows = getDb()
    .prepare(
      `SELECT s.name AS student,
              s.email,
              c.title AS course,
              c.category,
              e.progress_percentage,
              e.completion_status,
              e.enrollment_date,
              cert.issued_at AS certificate_issued_at
       FROM enrollments e
       JOIN users s ON s.id = e.student_id
       JOIN courses c ON c.id = e.course_id
       LEFT JOIN certificates cert ON cert.student_id = e.student_id AND cert.course_id = e.course_id
       ORDER BY s.name, c.title`
    )
    .all();

  const csv = toCsv([
    ['Student', 'Email', 'Course', 'Category', 'Progress %', 'Completion Status', 'Enrollment Date', 'Certificate Issued At'],
    ...rows.map((row) => [
      row.student,
      row.email,
      row.course,
      row.category,
      row.progress_percentage,
      row.completion_status,
      row.enrollment_date,
      row.certificate_issued_at || ''
    ])
  ]);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="learning-progress-report.csv"');
  res.send(csv);
});

function toCsv(rows) {
  return rows
    .map((row) =>
      row
        .map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`)
        .join(',')
    )
    .join('\n');
}

