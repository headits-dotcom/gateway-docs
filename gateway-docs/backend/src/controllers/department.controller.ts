import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../services/audit.service';

export const listDepartments = asyncHandler(async (_req: Request, res: Response) => {
  const departments = await prisma.department.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { documents: true, users: true } } },
  });
  res.json({ success: true, data: departments });
});

export const createDepartment = asyncHandler(async (req: Request, res: Response) => {
  const { name, code, description } = req.body;
  const department = await prisma.department.create({ data: { name, code, description } });
  await logAudit({ req, action: 'CREATE', entityType: 'Department', entityId: department.id });
  res.status(201).json({ success: true, data: department });
});

export const updateDepartment = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, code, description } = req.body;
  const department = await prisma.department.update({ where: { id }, data: { name, code, description } });
  await logAudit({ req, action: 'UPDATE', entityType: 'Department', entityId: id });
  res.json({ success: true, data: department });
});

export const deleteDepartment = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await prisma.department.delete({ where: { id } });
  await logAudit({ req, action: 'DELETE', entityType: 'Department', entityId: id });
  res.json({ success: true, message: 'Department deleted' });
});
