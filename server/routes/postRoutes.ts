import { Router } from 'express';
import {
  createNewPost,
  deleteExistingPost,
  getEditablePostById,
  getMyDrafts,
  getMyPosts,
  getPosts,
  getSinglePost,
  updateExistingPost,
} from '../controllers/postController';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.get('/', getPosts);
router.get('/mine', requireAuth, getMyPosts);
router.get('/me/drafts', requireAuth, getMyDrafts);
router.get('/edit/:id', requireAuth, getEditablePostById);
router.get('/:slug', optionalAuth, getSinglePost);

router.post('/', requireAuth, createNewPost);
router.put('/:id', requireAuth, updateExistingPost);
router.delete('/:id', requireAuth, deleteExistingPost);

export default router;
