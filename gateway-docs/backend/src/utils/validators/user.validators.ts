import { z } from 'zod';

const roleEnum = z.enum(['SUPER_ADMIN', 'DEPARTMENT_ADMIN', 'FACULTY', 'STUDENT']);

export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    role: roleEnum,
    departmentId: z.string().uuid().optional(),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    firstName: z.string().min(1).max(100).optional(),
    lastName: z.string().min(1).max(100).optional(),
    role: roleEnum.optional(),
    departmentId: z.string().uuid().optional().nullable(),
    isActive: z.boolean().optional(),
  }),
});
