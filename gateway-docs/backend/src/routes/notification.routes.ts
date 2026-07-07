import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { listNotifications, markAsRead, markAllAsRead } from '../controllers/notification.controller';

const router = Router();

router.get('/', requireAuth, listNotifications);
router.post('/:id/read', requireAuth, markAsRead);
router.post('/read-all', requireAuth, markAllAsRead);

export default router;
