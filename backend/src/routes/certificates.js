import { Router } from 'express';
import {
  downloadCertificate,
  getCertificates
} from '../controllers/certificateController.js';
import { authenticate } from '../middleware/authMiddleware.js';

export const certificatesRouter = Router();

certificatesRouter.get('/:studentId', authenticate, getCertificates);
certificatesRouter.get('/:studentId/download', authenticate, downloadCertificate);

