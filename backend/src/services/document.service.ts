import slugify from 'slugify';
import { v4 as uuid } from 'uuid';
import { Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';

/**
 * Generates a unique public slug for a document, used in shareable /documents/:slug
 * URLs and QR codes. Falls back to appending a short random suffix on collision.
 */
export async function generateUniqueSlug(title: string): Promise<string> {
  const base = slugify(title, { lower: true, strict: true }).slice(0, 80);
  let candidate = `${base}-${uuid().slice(0, 6)}`;

  // Extremely unlikely to collide given the uuid suffix, but check defensively.
  const existing = await prisma.document.findUnique({ where: { publicSlug: candidate } });
  if (existing) candidate = `${base}-${uuid()}`;

  return candidate;
}

/**
 * Builds a Prisma where-clause for document search/filtering, respecting
 * the requesting user's role-based visibility rules.
 */
export function buildVisibilityFilter(userRole: Role, userDepartmentId: string | null) {
  if (userRole === 'SUPER_ADMIN') return {};

  const roleFilter: Prisma.DocumentWhereInput = { allowedRoles: { has: userRole } };

  if (userRole === 'DEPARTMENT_ADMIN' && userDepartmentId) {
    return {
      OR: [roleFilter, { departmentId: userDepartmentId }],
    };
  }

  return roleFilter;
}

export interface SearchParams {
  q?: string;
  categoryId?: string;
  departmentId?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  tag?: string;
  page: number;
  limit: number;
  sortBy: 'createdAt' | 'title' | 'viewCount' | 'downloadCount';
  sortOrder: 'asc' | 'desc';
  userRole: Role;
  userDepartmentId: string | null;
}

export async function searchDocuments(params: SearchParams) {
  const {
    q,
    categoryId,
    departmentId,
    status,
    tag,
    page,
    limit,
    sortBy,
    sortOrder,
    userRole,
    userDepartmentId,
  } = params;

  const visibility = buildVisibilityFilter(userRole, userDepartmentId);

  const where: Prisma.DocumentWhereInput = {
    AND: [
      visibility,
      status ? { status } : { status: { not: undefined } },
      categoryId ? { categoryId } : {},
      departmentId ? { departmentId } : {},
      tag ? { tags: { some: { tag: { name: tag } } } } : {},
      q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
              { keywords: { contains: q, mode: 'insensitive' } },
              { searchVector: { contains: q, mode: 'insensitive' } },
              { tags: { some: { tag: { name: { contains: q, mode: 'insensitive' } } } } },
            ],
          }
        : {},
    ],
  };

  const [total, documents] = await Promise.all([
    prisma.document.count({ where }),
    prisma.document.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        category: true,
        department: true,
        tags: { include: { tag: true } },
        currentVersion: true,
        uploadedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    }),
  ]);

  return {
    documents,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function upsertTags(tagNames: string[]) {
  const unique = Array.from(new Set(tagNames.map((t) => t.trim()).filter(Boolean)));
  const tags = await Promise.all(
    unique.map((name) =>
      prisma.tag.upsert({
        where: { name },
        update: {},
        create: { name },
      })
    )
  );
  return tags;
}
