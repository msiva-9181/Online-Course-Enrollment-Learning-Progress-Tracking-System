import { Router } from 'express';
import { submitAssignment } from '../controllers/assignmentController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

export const assignmentSubmissionsRouter = Router();

assignmentSubmissionsRouter.post('/', authenticate, authorize('student', 'coordinator', 'admin'), submitAssignment);

