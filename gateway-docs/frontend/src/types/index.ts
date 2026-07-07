export type Role = 'SUPER_ADMIN' | 'DEPARTMENT_ADMIN' | 'FACULTY' | 'STUDENT';
export type DocumentStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  _count?: { documents: number; users: number };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  children?: Category[];
  _count?: { documents: number };
}

export interface Tag {
  id: string;
  name: string;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  versionNumber: number;
  fileName: string;
  fileUrl: string;
  fileSizeBytes: number;
  mimeType: string;
  changeNotes?: string | null;
  uploadedBy?: { firstName: string; lastName: string; email: string };
  createdAt: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  description?: string | null;
  keywords?: string | null;
  status: DocumentStatus;
  category?: Category | null;
  department?: Department | null;
  tags: { tag: Tag }[];
  currentVersion?: DocumentVersion | null;
  versions?: DocumentVersion[];
  qrCodeUrl?: string | null;
  publicSlug: string;
  viewCount: number;
  downloadCount: number;
  isConfidential: boolean;
  needsOcr?: boolean;
  allowedRoles: Role[];
  uploadedBy?: { id: string; firstName: string; lastName: string; email: string };
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  departmentId?: string | null;
  avatarUrl?: string | null;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: PaginationMeta;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}
