import { listUsers } from '../models/userModel.js';
import { asyncHandler } from '../utils/errors.js';

export const getUsers = asyncHandler((req, res) => {
  res.json({ data: listUsers(req.query.role) });
});

