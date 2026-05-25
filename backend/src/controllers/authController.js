import bcrypt from 'bcryptjs';
import { createUser, findUserByEmail, findUserById } from '../models/userModel.js';
import { asyncHandler, httpError } from '../utils/errors.js';
import { signToken } from '../utils/jwt.js';
import { assertEmail, assertEnum, assertPassword, requireFields, trimText } from '../utils/validation.js';

const ROLES = ['student', 'instructor', 'coordinator', 'admin'];

function authPayload(user) {
  return {
    user,
    token: signToken(user)
  };
}

export const register = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password', 'role']);

  const name = trimText(req.body.name);
  const email = assertEmail(req.body.email);
  const password = assertPassword(req.body.password);
  const role = trimText(req.body.role).toLowerCase();
  assertEnum('role', role, ROLES);

  if (findUserByEmail(email)) {
    throw httpError(409, 'Email is already registered');
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = createUser({ name, email, password: hashedPassword, role });

  res.status(201).json({
    data: authPayload(user),
    message: 'Registration successful'
  });
});

export const login = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);

  const email = assertEmail(req.body.email);
  const userWithPassword = findUserByEmail(email);

  if (!userWithPassword) {
    throw httpError(401, 'Invalid email or password');
  }

  const matches = await bcrypt.compare(String(req.body.password), userWithPassword.password);

  if (!matches) {
    throw httpError(401, 'Invalid email or password');
  }

  const user = findUserById(userWithPassword.id);
  res.json({
    data: authPayload(user),
    message: 'Login successful'
  });
});

export const profile = asyncHandler((req, res) => {
  res.json({ data: req.user });
});

