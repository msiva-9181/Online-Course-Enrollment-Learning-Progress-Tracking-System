import { Router } from 'express';
import { login, profile, register } from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';

export const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.get('/profile', authenticate, profile);

