import { Router } from 'express';
import { SearchController } from '../controllers/search.controller';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const controller = new SearchController();

router.use(authMiddleware);

router.get('/', controller.search);

export default router;

