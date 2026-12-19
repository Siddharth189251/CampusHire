import { Router } from 'express';
import {
  getMe,
  googleAuthCallback,
  login,
  logout,
  register,
  startGoogleAuth,
} from '../controllers/auth.controller.js';
import verifyToken from '../middlewares/auth.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate(registerSchema, 'body'), register);
router.post('/login', validate(loginSchema, 'body'), login);
router.post('/logout', logout);
router.get('/me', verifyToken, getMe);
router.get('/google', startGoogleAuth);
router.get('/google/callback', googleAuthCallback);

export default router;
