import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';
import { asyncHandler } from '../utils/asyncHandler';
import { hashPassword } from '../utils/password';
import { logAudit } from '../services/audit.service';

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, role, departmentId, search } = req.query as any;

  const where = {
    ...(role ? { role } : {}),
    ...(departmentId ? { departmentId } : {}),
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' as const } },
            { lastName: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        departmentId: true,
        department: { select: { name: true, code: true } },
        lastLoginAt: true,
        createdAt: true,
      },
    }),
  ]);

  res.json({
    success: true,
    data: users,
    pagination: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) || 1 },
  });
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, role, departmentId } = req.body;

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) throw ApiError.conflict('A user with this email already exists');

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { email: email.toLowerCase(), passwordHash, firstName, lastName, role, departmentId },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, departmentId: true },
  });

  await logAudit({ req, action: 'USER_CREATE', entityType: 'User', entityId: user.id, metadata: { email } });
  res.status(201).json({ success: true, data: user });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { firstName, lastName, role, departmentId, isActive } = req.body;

  const previous = await prisma.user.findUnique({ where: { id } });
  if (!previous) throw ApiError.notFound('User not found');

  const user = await prisma.user.update({
    where: { id },
    data: { firstName, lastName, role, departmentId, isActive },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      departmentId: true,
      isActive: true,
    },
  });

  if (role && role !== previous.role) {
    await logAudit({
      req,
      action: 'ROLE_CHANGE',
      entityType: 'User',
      entityId: id,
      metadata: { from: previous.role, to: role },
    });
  }
  if (isActive === false && previous.isActive) {
    await logAudit({ req, action: 'USER_DEACTIVATE', entityType: 'User', entityId: id });
  }

  res.json({ success: true, data: user });
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await prisma.user.update({ where: { id }, data: { isActive: false } });
  await logAudit({ req, action: 'USER_DEACTIVATE', entityType: 'User', entityId: id });
  res.json({ success: true, message: 'User deactivated' });
});
