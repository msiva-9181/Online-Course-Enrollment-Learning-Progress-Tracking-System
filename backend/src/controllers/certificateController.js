import { getDb } from '../database/connection.js';
import { requireStudentAccess } from '../middleware/authMiddleware.js';
import { asyncHandler, httpError } from '../utils/errors.js';
import { asPositiveInteger } from '../utils/validation.js';

export const getCertificates = asyncHandler((req, res) => {
  const studentId = asPositiveInteger('studentId', req.params.studentId);
  requireStudentAccess(req.user, studentId);

  const rows = getDb()
    .prepare(
      `SELECT cert.*,
              s.name AS student_name,
              c.title AS course_title,
              c.category,
              u.name AS instructor_name
       FROM certificates cert
       JOIN users s ON s.id = cert.student_id
       JOIN courses c ON c.id = cert.course_id
       JOIN users u ON u.id = c.instructor_id
       WHERE cert.student_id = ?
       ORDER BY cert.issued_at DESC`
    )
    .all(studentId);

  res.json({ data: rows });
});

export const downloadCertificate = asyncHandler((req, res) => {
  const studentId = asPositiveInteger('studentId', req.params.studentId);
  const courseId = asPositiveInteger('courseId', req.query.courseId);
  requireStudentAccess(req.user, studentId);

  const certificate = getDb()
    .prepare(
      `SELECT cert.*,
              s.name AS student_name,
              c.title AS course_title,
              c.category,
              u.name AS instructor_name
       FROM certificates cert
       JOIN users s ON s.id = cert.student_id
       JOIN courses c ON c.id = cert.course_id
       JOIN users u ON u.id = c.instructor_id
       WHERE cert.student_id = ? AND cert.course_id = ?`
    )
    .get(studentId, courseId);

  if (!certificate) {
    throw httpError(404, 'Certificate not found. Complete the course first.');
  }

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(certificate.course_title)} Certificate</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 0; padding: 48px; color: #17202a; background: #f7faf8; }
    .certificate { background: #fff; border: 8px solid #0f766e; padding: 52px; min-height: 420px; box-shadow: 0 20px 50px rgba(0,0,0,.12); }
    .eyebrow { color: #b45309; font-size: 14px; letter-spacing: 2px; text-transform: uppercase; }
    h1 { font-size: 42px; margin: 18px 0; }
    .student { font-size: 30px; font-weight: 700; margin: 22px 0; }
    .meta { margin-top: 36px; color: #4b5563; }
  </style>
</head>
<body>
  <section class="certificate">
    <div class="eyebrow">Certificate of Completion</div>
    <h1>${escapeHtml(certificate.course_title)}</h1>
    <p>This certifies that</p>
    <div class="student">${escapeHtml(certificate.student_name)}</div>
    <p>completed the ${escapeHtml(certificate.category)} course with ${escapeHtml(certificate.instructor_name)}.</p>
    <div class="meta">Issued on ${new Date(certificate.issued_at).toLocaleDateString('en-US')}</div>
  </section>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="certificate-${studentId}-${courseId}.html"`);
  res.send(html);
});

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

