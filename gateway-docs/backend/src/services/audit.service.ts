import { AuditAction } from '@prisma/client';
import { Request } from 'express';
import { prisma } from '../config/prisma';

interface LogParams {
  req?: Request;
  userId?: string | null;
  action: AuditAction;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

export async function logAudit(params: LogParams) {
  const { req, userId, action, entityType, entityId, metadata } = params;

  try {
    await prisma.auditLog.create({
      data: {
        userId: userId ?? req?.user?.sub ?? null,
        action,
        entityType,
        entityId,
        metadata: metadata as any,
        ipAddress: req?.ip,
        userAgent: req?.headers['user-agent'],
      },
    });
  } catch (err) {
    // Audit logging must never break the main request flow
    // eslint-disable-next-line no-console
    console.error('Failed to write audit log', err);
  }
}
