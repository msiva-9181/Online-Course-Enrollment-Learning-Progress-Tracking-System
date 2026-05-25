import { Router } from 'express';
import { exportProgressReport } from '../controllers/reportController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

export const reportsRouter = Router();

reportsRouter.get('/progress.csv', authenticate, authorize('instructor', 'coordinator', 'admin'), exportProgressReport);

