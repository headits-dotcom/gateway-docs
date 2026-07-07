import { z } from 'zod';

export const createDocumentSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(300),
    description: z.string().max(2000).optional(),
    keywords: z.string().max(500).optional(),
    categoryId: z.string().uuid().optional(),
    departmentId: z.string().uuid().optional(),
    tags: z.array(z.string()).optional().default([]),
    isConfidential: z.coerce.boolean().optional().default(false),
    allowedRoles: z
      .array(z.enum(['SUPER_ADMIN', 'DEPARTMENT_ADMIN', 'FACULTY', 'STUDENT']))
      .optional(),
  }),
});

export const updateDocumentSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(300).optional(),
    description: z.string().max(2000).optional(),
    keywords: z.string().max(500).optional(),
    categoryId: z.string().uuid().optional().nullable(),
    departmentId: z.string().uuid().optional().nullable(),
    tags: z.array(z.string()).optional(),
    isConfidential: z.coerce.boolean().optional(),
    allowedRoles: z
      .array(z.enum(['SUPER_ADMIN', 'DEPARTMENT_ADMIN', 'FACULTY', 'STUDENT']))
      .optional(),
  }),
  params: z.object({ id: z.string().uuid() }),
});

export const documentIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const searchDocumentsSchema = z.object({
  query: z.object({
    q: z.string().optional(),
    categoryId: z.string().uuid().optional(),
    departmentId: z.string().uuid().optional(),
    status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
    tag: z.string().optional(),
    page: z.coerce.number().min(1).optional().default(1),
    limit: z.coerce.number().min(1).max(100).optional().default(20),
    sortBy: z.enum(['createdAt', 'title', 'viewCount', 'downloadCount']).optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});

export const uploadVersionSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    changeNotes: z.string().max(1000).optional(),
  }),
});
