import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller';

const router = Router();

router.get('/', requireAuth, listCategories);
router.post('/', requireAuth, requireRole('SUPER_ADMIN', 'DEPARTMENT_ADMIN'), createCategory);
router.patch('/:id', requireAuth, requireRole('SUPER_ADMIN', 'DEPARTMENT_ADMIN'), updateCategory);
router.delete('/:id', requireAuth, requireRole('SUPER_ADMIN'), deleteCategory);

export default router;
