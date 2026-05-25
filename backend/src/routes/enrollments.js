import { Router } from 'express';
import {
  createEnrollment,
  getProgress,
  listEnrollments
} from '../controllers/enrollmentController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

export const enrollmentsRouter = Router();

enrollmentsRouter.get('/', authenticate, authorize('instructor', 'coordinator', 'admin'), listEnrollments);
enrollmentsRouter.post('/', authenticate, authorize('student', 'coordinator', 'admin'), createEnrollment);
enrollmentsRouter.get('/:studentId/progress', authenticate, getProgress);

