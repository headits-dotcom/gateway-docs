import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createUserSchema, updateUserSchema } from '../utils/validators/user.validators';
import { listUsers, createUser, updateUser, deleteUser } from '../controllers/user.controller';

const router = Router();

router.get('/', requireAuth, requireRole('SUPER_ADMIN', 'DEPARTMENT_ADMIN'), listUsers);
router.post('/', requireAuth, requireRole('SUPER_ADMIN'), validate(createUserSchema), createUser);
router.patch('/:id', requireAuth, requireRole('SUPER_ADMIN'), validate(updateUserSchema), updateUser);
router.delete('/:id', requireAuth, requireRole('SUPER_ADMIN'), deleteUser);

export default router;
