import { Router } from 'express';
import { getUsers } from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

export const usersRouter = Router();

usersRouter.get('/', authenticate, authorize('admin', 'coordinator', 'instructor'), getUsers);

