import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { buildVisibilityFilter } from '../services/document.service';

export const getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
  const visibility = buildVisibilityFilter(req.user!.role, req.user!.departmentId);

  const [
    totalDocuments,
    publishedCount,
    draftCount,
    archivedCount,
    needsOcrCount,
    totalDepartments,
    totalCategories,
    totalUsers,
    recentDocuments,
    topViewed,
    byCategory,
    byDepartment,
    recentActivity,
  ] = await Promise.all([
    prisma.document.count({ where: visibility }),
    prisma.document.count({ where: { AND: [visibility, { status: 'PUBLISHED' }] } }),
    prisma.document.count({ where: { AND: [visibility, { status: 'DRAFT' }] } }),
    prisma.document.count({ where: { AND: [visibility, { status: 'ARCHIVED' }] } }),
    prisma.document.count({ where: { AND: [visibility, { needsOcr: true }] } }),
    prisma.department.count(),
    prisma.category.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.document.findMany({
      where: visibility,
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: { category: true, department: true, uploadedBy: { select: { firstName: true, lastName: true } } },
    }),
    prisma.document.findMany({
      where: visibility,
      orderBy: { viewCount: 'desc' },
      take: 5,
      select: { id: true, title: true, viewCount: true, downloadCount: true },
    }),
    prisma.category.findMany({
      select: { id: true, name: true, _count: { select: { documents: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.department.findMany({
      select: { id: true, name: true, _count: { select: { documents: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 15,
      include: { user: { select: { firstName: true, lastName: true, email: true } } },
    }),
  ]);

  res.json({
    success: true,
    data: {
      summary: {
        totalDocuments,
        publishedCount,
        draftCount,
        archivedCount,
        needsOcrCount,
        totalDepartments,
        totalCategories,
        totalUsers,
      },
      recentDocuments,
      topViewed,
      documentsByCategory: byCategory.map((c) => ({ name: c.name, count: c._count.documents })),
      documentsByDepartment: byDepartment.map((d) => ({ name: d.name, count: d._count.documents })),
      recentActivity,
    },
  });
});
