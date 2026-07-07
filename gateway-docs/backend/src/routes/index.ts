import { Router } from 'express';
import authRoutes from './auth.routes';
import documentRoutes from './document.routes';
import userRoutes from './user.routes';
import departmentRoutes from './department.routes';
import categoryRoutes from './category.routes';
import notificationRoutes from './notification.routes';
import dashboardRoutes from './dashboard.routes';
import auditRoutes from './audit.routes';

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, message: 'Gateway Docs API is healthy' }));

router.use('/auth', authRoutes);
router.use('/documents', documentRoutes);
router.use('/users', userRoutes);
router.use('/departments', departmentRoutes);
router.use('/categories', categoryRoutes);
router.use('/notifications', notificationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/audit-logs', auditRoutes);

export default router;
