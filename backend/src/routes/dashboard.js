import { Router } from 'express';
import {
  getCourseCompletion,
  getSummary,
  getTopStudents
} from '../controllers/dashboardController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

export const dashboardRouter = Router();

dashboardRouter.get('/summary', authenticate, authorize('instructor', 'coordinator', 'admin'), getSummary);
dashboardRouter.get('/top-students', authenticate, authorize('instructor', 'coordinator', 'admin'), getTopStudents);
dashboardRouter.get('/course-completion', authenticate, authorize('instructor', 'coordinator', 'admin'), getCourseCompletion);

