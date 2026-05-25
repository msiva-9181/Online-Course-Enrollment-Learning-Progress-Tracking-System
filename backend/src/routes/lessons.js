import { Router } from 'express';
import {
  completeLesson,
  createLesson,
  getLessonsByCourse
} from '../controllers/lessonController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

export const lessonsRouter = Router();

lessonsRouter.post('/', authenticate, authorize('instructor', 'coordinator', 'admin'), createLesson);
lessonsRouter.get('/:courseId', authenticate, getLessonsByCourse);
lessonsRouter.post('/:lessonId/complete', authenticate, authorize('student', 'coordinator', 'admin'), completeLesson);

