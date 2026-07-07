-- ============================================================================
-- Gateway Docs - Initial schema migration
-- Generated to match prisma/schema.prisma
-- ============================================================================

-- Enums
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'DEPARTMENT_ADMIN', 'FACULTY', 'STUDENT');
CREATE TYPE "DocumentStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "StorageProvider" AS ENUM ('SUPABASE', 'LOCAL');
CREATE TYPE "NotificationType" AS ENUM ('DOCUMENT_PUBLISHED', 'DOCUMENT_UPDATED', 'DOCUMENT_ARCHIVED', 'SYSTEM');
CREATE TYPE "AuditAction" AS ENUM (
  'LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'CREATE', 'UPDATE', 'DELETE', 'PUBLISH',
  'ARCHIVE', 'RESTORE', 'DOWNLOAD', 'VIEW', 'VERSION_UPLOAD', 'VERSION_ROLLBACK',
  'ROLE_CHANGE', 'USER_CREATE', 'USER_DEACTIVATE'
);

-- Department
CREATE TABLE "Department" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "code" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

-- User
CREATE TABLE "User" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "firstName" TEXT NOT NULL,
  "lastName" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'STUDENT',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "departmentId" TEXT REFERENCES "Department"("id"),
  "avatarUrl" TEXT,
  "lastLoginAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "User_role_idx" ON "User"("role");
CREATE INDEX "User_departmentId_idx" ON "User"("departmentId");

-- RefreshToken
CREATE TABLE "RefreshToken" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "token" TEXT NOT NULL UNIQUE,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revoked" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- Category
CREATE TABLE "Category" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "slug" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "parentId" TEXT REFERENCES "Category"("id"),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

-- Tag
CREATE TABLE "Tag" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Document
CREATE TABLE "Document" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "keywords" TEXT,
  "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
  "categoryId" TEXT REFERENCES "Category"("id"),
  "departmentId" TEXT REFERENCES "Department"("id"),
  "currentVersionId" TEXT UNIQUE,
  "qrCodeUrl" TEXT,
  "publicSlug" TEXT NOT NULL UNIQUE,
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  "downloadCount" INTEGER NOT NULL DEFAULT 0,
  "uploadedById" TEXT NOT NULL REFERENCES "User"("id"),
  "isConfidential" BOOLEAN NOT NULL DEFAULT false,
  "allowedRoles" "Role"[] NOT NULL DEFAULT ARRAY['SUPER_ADMIN','DEPARTMENT_ADMIN','FACULTY','STUDENT']::"Role"[],
  "publishedAt" TIMESTAMP(3),
  "archivedAt" TIMESTAMP(3),
  "searchVector" TEXT,
  "needsOcr" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "Document_status_idx" ON "Document"("status");
CREATE INDEX "Document_categoryId_idx" ON "Document"("categoryId");
CREATE INDEX "Document_departmentId_idx" ON "Document"("departmentId");
CREATE INDEX "Document_title_idx" ON "Document"("title");

-- DocumentVersion
CREATE TABLE "DocumentVersion" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "documentId" TEXT NOT NULL REFERENCES "Document"("id") ON DELETE CASCADE,
  "versionNumber" INTEGER NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileUrl" TEXT NOT NULL,
  "fileSizeBytes" INTEGER NOT NULL,
  "mimeType" TEXT NOT NULL,
  "storageProvider" "StorageProvider" NOT NULL DEFAULT 'SUPABASE',
  "checksum" TEXT,
  "changeNotes" TEXT,
  "uploadedById" TEXT NOT NULL REFERENCES "User"("id"),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("documentId", "versionNumber")
);
CREATE INDEX "DocumentVersion_documentId_idx" ON "DocumentVersion"("documentId");

ALTER TABLE "Document"
  ADD CONSTRAINT "Document_currentVersionId_fkey"
  FOREIGN KEY ("currentVersionId") REFERENCES "DocumentVersion"("id");

-- DocumentTag (join table)
CREATE TABLE "DocumentTag" (
  "documentId" TEXT NOT NULL REFERENCES "Document"("id") ON DELETE CASCADE,
  "tagId" TEXT NOT NULL REFERENCES "Tag"("id") ON DELETE CASCADE,
  PRIMARY KEY ("documentId", "tagId")
);

-- Notification
CREATE TABLE "Notification" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "type" "NotificationType" NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "link" TEXT,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Notification_userId_isRead_idx" ON "Notification"("userId", "isRead");

-- AuditLog
CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT REFERENCES "User"("id"),
  "action" "AuditAction" NOT NULL,
  "entityType" TEXT,
  "entityId" TEXT,
  "metadata" JSONB,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- SystemSetting
CREATE TABLE "SystemSetting" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "key" TEXT NOT NULL UNIQUE,
  "value" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
