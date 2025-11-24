import { Router } from 'express';
import { AuditController } from '../controllers/audit.controller';
import { authMiddleware, authorize } from '../middleware/auth';

const router = Router();
const controller = new AuditController();

router.use(authMiddleware);
router.use(authorize('SUPER_ADMIN')); // Only super admins can view audit logs

router.get('/logs', controller.getLogs);
router.get('/logs/export', controller.exportLogs);

export default router;

