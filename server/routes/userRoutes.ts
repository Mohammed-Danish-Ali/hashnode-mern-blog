import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/userController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.put('/profile', requireAuth, updateProfile);
router.put('/me', requireAuth, updateProfile);
router.get('/:username', getProfile);

export default router;
