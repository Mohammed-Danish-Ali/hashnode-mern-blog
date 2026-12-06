import { Router } from 'express';
import { login, logout, me, register, session } from '../controllers/authController';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/session', optionalAuth, session);
router.get('/me', requireAuth, me);

export default router;
