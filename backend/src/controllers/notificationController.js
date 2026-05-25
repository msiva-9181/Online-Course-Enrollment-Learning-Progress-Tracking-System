import { getDb } from '../database/connection.js';
import { asyncHandler, httpError } from '../utils/errors.js';
import { asPositiveInteger } from '../utils/validation.js';

export const getNotifications = asyncHandler((req, res) => {
  const notifications = getDb()
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
    .all(req.user.id);

  res.json({ data: notifications });
});

export const markNotificationRead = asyncHandler((req, res) => {
  const id = asPositiveInteger('id', req.params.id);
  const notification = getDb().prepare('SELECT * FROM notifications WHERE id = ?').get(id);

  if (!notification) {
    throw httpError(404, 'Notification not found');
  }

  if (notification.user_id !== req.user.id && !['admin', 'coordinator'].includes(req.user.role)) {
    throw httpError(403, 'You cannot update this notification');
  }

  getDb().prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(id);
  res.json({ data: { ...notification, is_read: 1 }, message: 'Notification marked as read' });
});

