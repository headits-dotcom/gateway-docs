import { NotificationType, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { sendEmail, documentPublishedEmail } from './email.service';

/**
 * Notify all users who should be informed about a document event.
 * Targets: everyone in the allowedRoles set, optionally scoped to a department.
 */
export async function notifyDocumentEvent(params: {
  documentId: string;
  documentTitle: string;
  type: NotificationType;
  allowedRoles: Role[];
  departmentId?: string | null;
  publicSlug: string;
}) {
  const { documentTitle, type, allowedRoles, departmentId, publicSlug } = params;

  const recipients = await prisma.user.findMany({
    where: {
      isActive: true,
      role: { in: allowedRoles },
      ...(departmentId ? { OR: [{ departmentId }, { role: 'SUPER_ADMIN' }] } : {}),
    },
    select: { id: true, email: true },
  });

  if (recipients.length === 0) return;

  const titleMap: Record<NotificationType, string> = {
    DOCUMENT_PUBLISHED: 'New document published',
    DOCUMENT_UPDATED: 'Document updated',
    DOCUMENT_ARCHIVED: 'Document archived',
    SYSTEM: 'System notification',
  };

  await prisma.notification.createMany({
    data: recipients.map((r) => ({
      userId: r.id,
      type,
      title: titleMap[type],
      message: `"${documentTitle}" ${
        type === 'DOCUMENT_PUBLISHED'
          ? 'has been published and is now available.'
          : type === 'DOCUMENT_ARCHIVED'
          ? 'has been archived.'
          : 'has been updated.'
      }`,
      link: `/documents/${publicSlug}`,
    })),
  });

  if (env.EMAIL_NOTIFICATIONS_ENABLED && type === 'DOCUMENT_PUBLISHED') {
    const { subject, html } = documentPublishedEmail({
      title: documentTitle,
      url: `${env.APP_PUBLIC_URL}/documents/${publicSlug}`,
    });
    await sendEmail({ to: recipients.map((r) => r.email), subject, html });
  }
}
