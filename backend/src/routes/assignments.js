import { Router } from 'express';
import { createAssignment } from '../controllers/assignmentController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

export const assignmentsRouter = Router();

assignmentsRouter.post('/', authenticate, authorize('instructor', 'coordinator', 'admin'), createAssignment);

