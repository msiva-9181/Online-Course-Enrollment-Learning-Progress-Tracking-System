import { getDb } from '../database/connection.js';
import { httpError } from '../utils/errors.js';
import { verifyToken } from '../utils/jwt.js';

export function authenticate(req, res, next) {
  const header = req.header('Authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    next(httpError(401, 'Authentication required'));
    return;
  }

  try {
    const payload = verifyToken(token);
    const user = getDb()
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(payload.id);

    if (!user) {
      next(httpError(401, 'Authenticated user no longer exists'));
      return;
    }

    req.user = user;
    next();
  } catch {
    next(httpError(401, 'Invalid or expired token'));
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      next(httpError(401, 'Authentication required'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(httpError(403, `Requires one of these roles: ${roles.join(', ')}`));
      return;
    }

    next();
  };
}

export function canAccessStudent(user, studentId) {
  return (
    user?.role === 'admin' ||
    user?.role === 'coordinator' ||
    user?.role === 'instructor' ||
    (user?.role === 'student' && Number(user.id) === Number(studentId))
  );
}

export function requireStudentAccess(user, studentId) {
  if (!canAccessStudent(user, studentId)) {
    throw httpError(403, 'You do not have permission to access this student record');
  }
}

