import { httpError } from './errors.js';

export function requireFields(body, fields) {
  const missing = fields.filter((field) => {
    const value = body[field];
    return value === undefined || value === null || String(value).trim() === '';
  });

  if (missing.length) {
    throw httpError(400, 'Missing required fields', { missing });
  }
}

export function assertEnum(field, value, allowed) {
  if (!allowed.includes(value)) {
    throw httpError(400, `${field} must be one of: ${allowed.join(', ')}`);
  }
}

export function asPositiveInteger(field, value) {
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) {
    throw httpError(400, `${field} must be a positive integer`);
  }
  return number;
}

export function asOptionalPositiveInteger(field, value, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  return asPositiveInteger(field, value);
}

export function assertFutureDate(field, value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw httpError(400, `${field} must be a valid date`);
  }
  return date.toISOString();
}

export function trimText(value) {
  return String(value ?? '').trim();
}

export function assertEmail(value) {
  const email = trimText(value).toLowerCase();
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!valid) {
    throw httpError(400, 'A valid email address is required');
  }

  return email;
}

export function assertPassword(value) {
  const password = String(value ?? '');

  if (password.length < 6) {
    throw httpError(400, 'Password must be at least 6 characters');
  }

  return password;
}
