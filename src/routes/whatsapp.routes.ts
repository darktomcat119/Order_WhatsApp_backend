import { Router } from 'express';
import { WhatsAppController } from '../controllers/whatsapp.controller';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const controller = new WhatsAppController();

router.use(authMiddleware);

router.post('/send', ...controller.send);
router.get('/messages/:orderId', controller.getMessages);

export default router;

