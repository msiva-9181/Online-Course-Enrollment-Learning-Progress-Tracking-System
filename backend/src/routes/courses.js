import { Router } from 'express';
import {
  createCourse,
  deleteCourse,
  getCourse,
  listCourses,
  updateCourse
} from '../controllers/courseController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

export const coursesRouter = Router();

coursesRouter.get('/', authenticate, listCourses);
coursesRouter.get('/:id', authenticate, getCourse);
coursesRouter.post('/', authenticate, authorize('instructor', 'coordinator', 'admin'), createCourse);
coursesRouter.put('/:id', authenticate, authorize('instructor', 'coordinator', 'admin'), updateCourse);
coursesRouter.delete('/:id', authenticate, authorize('instructor', 'coordinator', 'admin'), deleteCourse);

