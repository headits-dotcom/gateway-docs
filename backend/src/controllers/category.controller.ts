import { Request, Response } from 'express';
import slugify from 'slugify';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../services/audit.service';

export const listCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { children: true, _count: { select: { documents: true } } },
  });
  res.json({ success: true, data: categories });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const { name, description, parentId } = req.body;
  const slug = slugify(name, { lower: true, strict: true });
  const category = await prisma.category.create({ data: { name, slug, description, parentId } });
  await logAudit({ req, action: 'CREATE', entityType: 'Category', entityId: category.id });
  res.status(201).json({ success: true, data: category });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, description, parentId } = req.body;
  const data: Record<string, unknown> = { description, parentId };
  if (name) {
    data.name = name;
    data.slug = slugify(name, { lower: true, strict: true });
  }
  const category = await prisma.category.update({ where: { id }, data });
  await logAudit({ req, action: 'UPDATE', entityType: 'Category', entityId: id });
  res.json({ success: true, data: category });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await prisma.category.delete({ where: { id } });
  await logAudit({ req, action: 'DELETE', entityType: 'Category', entityId: id });
  res.json({ success: true, message: 'Category deleted' });
});
