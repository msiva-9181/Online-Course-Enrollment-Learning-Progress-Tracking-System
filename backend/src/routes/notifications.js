import { Router } from 'express';
import {
  getNotifications,
  markNotificationRead
} from '../controllers/notificationController.js';
import { authenticate } from '../middleware/authMiddleware.js';

export const notificationsRouter = Router();

notificationsRouter.get('/', authenticate, getNotifications);
notificationsRouter.put('/:id/read', authenticate, markNotificationRead);

