import { Router } from 'express';
import { getPostsByTag, getTags } from '../controllers/tagController';

const router = Router();

router.get('/', getTags);
router.get('/:slug/posts', getPostsByTag);

export default router;
