import { Router } from 'express';
import { UsersController } from '../controllers/users.controller';
import { authMiddleware, authorize } from '../middleware/auth';

const router = Router();
const controller = new UsersController();

// All routes require authentication
router.use(authMiddleware);

// Routes that require SUPER_ADMIN
router.get('/', authorize('SUPER_ADMIN'), controller.getAll);
router.get('/:id', authorize('SUPER_ADMIN'), controller.getById);
router.post('/', authorize('SUPER_ADMIN'), ...controller.create);
router.delete('/:id', authorize('SUPER_ADMIN'), controller.delete);

// Update route: users can update themselves, SUPER_ADMIN can update anyone
router.patch('/:id', ...controller.update);

export default router;

