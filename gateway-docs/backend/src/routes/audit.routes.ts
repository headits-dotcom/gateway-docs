import { Router } from 'express';
import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'DEPARTMENT_ADMIN'),
  asyncHandler(async (req: Request, res: Response) => {
    const { page = 1, limit = 50, action, userId, entityType } = req.query as any;

    const where = {
      ...(action ? { action } : {}),
      ...(userId ? { userId } : {}),
      ...(entityType ? { entityType } : {}),
    };

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        include: { user: { select: { firstName: true, lastName: true, email: true, role: true } } },
      }),
    ]);

    res.json({
      success: true,
      data: logs,
      pagination: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) || 1 },
    });
  })
);

export default router;
