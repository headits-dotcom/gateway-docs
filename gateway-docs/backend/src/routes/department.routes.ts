import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import {
  listDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../controllers/department.controller';

const router = Router();

router.get('/', requireAuth, listDepartments);
router.post('/', requireAuth, requireRole('SUPER_ADMIN'), createDepartment);
router.patch('/:id', requireAuth, requireRole('SUPER_ADMIN'), updateDepartment);
router.delete('/:id', requireAuth, requireRole('SUPER_ADMIN'), deleteDepartment);

export default router;
