import { Router } from 'express';
import { OrdersController } from '../controllers/orders.controller';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const controller = new OrdersController();

// All routes require authentication
router.use(authMiddleware);

router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', ...controller.create);
router.patch('/:id', ...controller.update);
router.patch('/:id/status', ...controller.updateStatus);
router.get('/:id/history', controller.getHistory);
router.get('/:id/status-history', controller.getStatusHistory);

export default router;

