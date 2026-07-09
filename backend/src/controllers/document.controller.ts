import { env } from "../config/env";
import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';
import { asyncHandler } from '../utils/asyncHandler';
import { getStorageProvider } from '../services/storage';
import { extractSearchableText } from '../services/textExtraction.service';
import { generateDocumentQrCode } from '../services/qrcode.service';
import { logAudit } from '../services/audit.service';
import { notifyDocumentEvent } from '../services/notification.service';
import {
  generateUniqueSlug,
  searchDocuments,
  upsertTags,
} from '../services/document.service';

// ----------------------------------------------------------------------------
// CREATE (with initial version file upload)
// ----------------------------------------------------------------------------
export const createDocument = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw ApiError.badRequest('A document file is required');

  const { title, description, keywords, categoryId, departmentId, tags, isConfidential, allowedRoles } =
    req.body;

  const storage = getStorageProvider();
  const uploadResult = await storage.upload({
    buffer: req.file.buffer,
    fileName: req.file.originalname,
    mimeType: req.file.mimetype,
    folder: 'documents',
  });

  const publicSlug = await generateUniqueSlug(title);
  const tagRecords = tags?.length ? await upsertTags(tags) : [];
  const extraction = await extractSearchableText(req.file.buffer, req.file.mimetype);

  const document = await prisma.$transaction(async (tx) => {
    const doc = await tx.document.create({
      data: {
        title,
        description,
        keywords,
        categoryId: categoryId || null,
        departmentId: departmentId || null,
        publicSlug,
        isConfidential: isConfidential ?? false,
        allowedRoles: allowedRoles?.length ? allowedRoles : undefined,
        uploadedById: req.user!.sub,
        status: 'DRAFT',
        searchVector: extraction.text || null,
        needsOcr: extraction.needsOcr,
        tags: { create: tagRecords.map((t) => ({ tagId: t.id })) },
      },
    });

    const version = await tx.documentVersion.create({
      data: {
        documentId: doc.id,
        versionNumber: 1,
        fileName: req.file!.originalname,
        fileUrl: uploadResult.storageKey,
        fileSizeBytes: uploadResult.sizeBytes,
        mimeType: req.file!.mimetype,
        storageProvider: process.env.STORAGE_PROVIDER === 'SUPABASE' ? 'SUPABASE' : 'LOCAL',
        uploadedById: req.user!.sub,
      },
    });

    return tx.document.update({
      where: { id: doc.id },
      data: { currentVersionId: version.id },
      include: { currentVersion: true, category: true, department: true, tags: { include: { tag: true } } },
    });
  });

  const qrCodeUrl = await generateDocumentQrCode(document.publicSlug);
  const updated = await prisma.document.update({
    where: { id: document.id },
    data: { qrCodeUrl },
  });

  await logAudit({
    req,
    action: 'CREATE',
    entityType: 'Document',
    entityId: document.id,
    metadata: { title },
  });

  res.status(201).json({ success: true, data: { ...document, qrCodeUrl: updated.qrCodeUrl } });
});

// ----------------------------------------------------------------------------
// SEARCH / LIST
// ----------------------------------------------------------------------------
export const listDocuments = asyncHandler(async (req: Request, res: Response) => {
  const { q, categoryId, departmentId, status, tag, page, limit, sortBy, sortOrder } = req.query as any;

  const result = await searchDocuments({
    q,
    categoryId,
    departmentId,
    status,
    tag,
    page: Number(page) || 1,
    limit: Number(limit) || 20,
    sortBy: sortBy || 'createdAt',
    sortOrder: sortOrder || 'desc',
    userRole: req.user!.role,
    userDepartmentId: req.user!.departmentId,
  });

  res.json({ success: true, data: result.documents, pagination: result.pagination });
});

// ----------------------------------------------------------------------------
// GET SINGLE (by id or public slug)
// ----------------------------------------------------------------------------
export const getDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const document = await prisma.document.findFirst({
    where: { OR: [{ id }, { publicSlug: id }] },
    include: {
      category: true,
      department: true,
      tags: { include: { tag: true } },
      currentVersion: true,
      versions: { orderBy: { versionNumber: 'desc' } },
      uploadedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  });

  if (!document) throw ApiError.notFound('Document not found');

  if (req.user && req.user.role !== 'SUPER_ADMIN') {
    const visible =
      document.allowedRoles.includes(req.user.role) ||
      (req.user.departmentId && document.departmentId === req.user.departmentId);
    if (!visible) throw ApiError.forbidden('You do not have access to this document');
  }

  await prisma.document.update({ where: { id: document.id }, data: { viewCount: { increment: 1 } } });
  await logAudit({ req, action: 'VIEW', entityType: 'Document', entityId: document.id });

  res.json({ success: true, data: document });
});

// ----------------------------------------------------------------------------
// UPDATE METADATA
// ----------------------------------------------------------------------------
export const updateDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, description, keywords, categoryId, departmentId, tags, isConfidential, allowedRoles } =
    req.body;

  const existing = await prisma.document.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Document not found');

  let tagOps = {};
  if (tags) {
    const tagRecords = await upsertTags(tags);
    tagOps = {
      tags: {
        deleteMany: {},
        create: tagRecords.map((t) => ({ tagId: t.id })),
      },
    };
  }

  const document = await prisma.document.update({
    where: { id },
    data: {
      title,
      description,
      keywords,
      categoryId,
      departmentId,
      isConfidential,
      allowedRoles,
      ...tagOps,
    },
    include: { category: true, department: true, tags: { include: { tag: true } }, currentVersion: true },
  });

  await logAudit({ req, action: 'UPDATE', entityType: 'Document', entityId: id });

    const response = {
        ...document,
        currentVersion: document.currentVersion
            ? {
                ...document.currentVersion,
                fileUrl: `${env.LOCAL_STORAGE_PUBLIC_URL}/${document.currentVersion.fileUrl}`,
            }
            : null,
    };

    res.json({
        success: true,
        data: response,
    });

});


// ----------------------------------------------------------------------------
// PUBLISH / ARCHIVE / RESTORE
// ----------------------------------------------------------------------------
export const publishDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const document = await prisma.document.update({
    where: { id },
    data: { status: 'PUBLISHED', publishedAt: new Date(), archivedAt: null },
  });

  await logAudit({ req, action: 'PUBLISH', entityType: 'Document', entityId: id });
  await notifyDocumentEvent({
    documentId: document.id,
    documentTitle: document.title,
    type: 'DOCUMENT_PUBLISHED',
    allowedRoles: document.allowedRoles,
    departmentId: document.departmentId,
    publicSlug: document.publicSlug,
  });

  res.json({ success: true, data: document });
});

export const archiveDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const document = await prisma.document.update({
    where: { id },
    data: { status: 'ARCHIVED', archivedAt: new Date() },
  });

  await logAudit({ req, action: 'ARCHIVE', entityType: 'Document', entityId: id });
  res.json({ success: true, data: document });
});

export const restoreDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const document = await prisma.document.update({
    where: { id },
    data: { status: 'DRAFT', archivedAt: null },
  });

  await logAudit({ req, action: 'RESTORE', entityType: 'Document', entityId: id });
  res.json({ success: true, data: document });
});

// ----------------------------------------------------------------------------
// DELETE
// ----------------------------------------------------------------------------
export const deleteDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const document = await prisma.document.findUnique({ where: { id }, include: { versions: true } });
  if (!document) throw ApiError.notFound('Document not found');

  const storage = getStorageProvider();
  // Best-effort cleanup of stored files; DB record removal is authoritative.document.versions.map((v) => storage.delete(v.fileUrl))
    await Promise.allSettled(
        document.versions.map((v) => storage.delete(v.fileUrl))
    );

  await prisma.document.delete({ where: { id } });
  await logAudit({ req, action: 'DELETE', entityType: 'Document', entityId: id, metadata: { title: document.title } });

  res.json({ success: true, message: 'Document permanently deleted' });
});

// ----------------------------------------------------------------------------
// VERSIONING
// ----------------------------------------------------------------------------
export const uploadNewVersion = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { changeNotes } = req.body;

  if (!req.file) throw ApiError.badRequest('A file is required to create a new version');

  const document = await prisma.document.findUnique({
    where: { id },
    include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } },
  });
  if (!document) throw ApiError.notFound('Document not found');

  const nextVersionNumber = (document.versions[0]?.versionNumber ?? 0) + 1;

  const storage = getStorageProvider();
  const uploadResult = await storage.upload({
    buffer: req.file.buffer,
    fileName: req.file.originalname,
    mimeType: req.file.mimetype,
    folder: 'documents',
  });

  const extraction = await extractSearchableText(req.file.buffer, req.file.mimetype);

  const version = await prisma.documentVersion.create({
    data: {
      documentId: id,
      versionNumber: nextVersionNumber,
      fileName: req.file.originalname,
      fileUrl: uploadResult.storageKey,
      fileSizeBytes: uploadResult.sizeBytes,
      mimeType: req.file.mimetype,
      storageProvider: process.env.STORAGE_PROVIDER === 'SUPABASE' ? 'SUPABASE' : 'LOCAL',
      changeNotes,
      uploadedById: req.user!.sub,
    },
  });

  await prisma.document.update({
    where: { id },
    data: {
      currentVersionId: version.id,
      searchVector: extraction.text || undefined,
      needsOcr: extraction.needsOcr,
    },
  });

  await logAudit({
    req,
    action: 'VERSION_UPLOAD',
    entityType: 'Document',
    entityId: id,
    metadata: { versionNumber: nextVersionNumber },
  });

  await notifyDocumentEvent({
    documentId: document.id,
    documentTitle: document.title,
    type: 'DOCUMENT_UPDATED',
    allowedRoles: document.allowedRoles,
    departmentId: document.departmentId,
    publicSlug: document.publicSlug,
  });

  res.status(201).json({ success: true, data: version });
});

export const listVersions = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const versions = await prisma.documentVersion.findMany({
    where: { documentId: id },
    orderBy: { versionNumber: 'desc' },
    include: { uploadedBy: { select: { firstName: true, lastName: true, email: true } } },
  });
  res.json({ success: true, data: versions });
});

export const rollbackVersion = asyncHandler(async (req: Request, res: Response) => {
  const { id, versionId } = req.params as { id: string; versionId: string };

  const version = await prisma.documentVersion.findFirst({ where: { id: versionId, documentId: id } });
  if (!version) throw ApiError.notFound('Version not found for this document');

  await prisma.document.update({ where: { id }, data: { currentVersionId: version.id } });
  await logAudit({
    req,
    action: 'VERSION_ROLLBACK',
    entityType: 'Document',
    entityId: id,
    metadata: { versionId, versionNumber: version.versionNumber },
  });

  res.json({ success: true, message: `Rolled back to version ${version.versionNumber}`, data: version });
});

// ----------------------------------------------------------------------------
// DOWNLOAD TRACKING
// ----------------------------------------------------------------------------
export const trackDownload = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const document = await prisma.document.update({
    where: { id },
    data: {
      downloadCount: {
        increment: 1,
      },
    },
    include: {
      currentVersion: true,
    },
  });

  await logAudit({
    req,
    action: "DOWNLOAD",
    entityType: "Document",
    entityId: id,
  });

  const storageKey = document.currentVersion?.fileUrl;

  const fileUrl = storageKey
    ? `${env.LOCAL_STORAGE_PUBLIC_URL}/${storageKey}`
    : null;

  res.json({
    success: true,
    data: {
      fileUrl,
    },
  });
});