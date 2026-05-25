import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { apiLogger } from './middleware/logger.js';
import { assignmentsRouter } from './routes/assignments.js';
import { assignmentSubmissionsRouter } from './routes/assignmentSubmissions.js';
import { authRouter } from './routes/auth.js';
import { certificatesRouter } from './routes/certificates.js';
import { coursesRouter } from './routes/courses.js';
import { dashboardRouter } from './routes/dashboard.js';
import { enrollmentsRouter } from './routes/enrollments.js';
import { lessonsRouter } from './routes/lessons.js';
import { notificationsRouter } from './routes/notifications.js';
import { reportsRouter } from './routes/reports.js';
import { usersRouter } from './routes/users.js';
import { errorHandler } from './middleware/errorMiddleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  const clientOrigin = process.env.CLIENT_ORIGIN;

  app.use(
    cors({
      origin: clientOrigin ? clientOrigin.split(',').map((origin) => origin.trim()) : true
    })
  );
  app.use(apiLogger);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'LearnTrack API' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/courses', coursesRouter);
  app.use('/api/enrollments', enrollmentsRouter);
  app.use('/api/lessons', lessonsRouter);
  app.use('/api/assignments', assignmentsRouter);
  app.use('/api/assignment-submissions', assignmentSubmissionsRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/certificates', certificatesRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  const frontendDist = path.resolve(__dirname, '..', '..', 'frontend', 'dist');
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(path.join(frontendDist, 'index.html'), (error) => {
      if (error) {
        next();
      }
    });
  });

  app.use(errorHandler);
  return app;
}
