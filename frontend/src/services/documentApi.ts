import { api } from './apiClient';
import { ApiResponse, DocumentItem, DocumentVersion } from '../types';

export interface DocumentSearchFilters {
  q?: string;
  categoryId?: string;
  departmentId?: string;
  status?: string;
  tag?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export async function searchDocuments(filters: DocumentSearchFilters) {
  const { data } = await api.get<ApiResponse<DocumentItem[]>>('/documents', { params: filters });
  return data;
}

export async function getDocument(idOrSlug: string) {
  const { data } = await api.get<ApiResponse<DocumentItem>>(`/documents/${idOrSlug}`);
  return data.data;
}

export async function createDocument(formData: FormData) {
  const { data } = await api.post<ApiResponse<DocumentItem>>('/documents', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

export async function updateDocument(id: string, payload: Partial<DocumentItem> & { tags?: string[] }) {
  const { data } = await api.patch<ApiResponse<DocumentItem>>(`/documents/${id}`, payload);
  return data.data;
}

export async function publishDocument(id: string) {
  const { data } = await api.post<ApiResponse<DocumentItem>>(`/documents/${id}/publish`);
  return data.data;
}

export async function archiveDocument(id: string) {
  const { data } = await api.post<ApiResponse<DocumentItem>>(`/documents/${id}/archive`);
  return data.data;
}

export async function restoreDocument(id: string) {
  const { data } = await api.post<ApiResponse<DocumentItem>>(`/documents/${id}/restore`);
  return data.data;
}

export async function deleteDocument(id: string) {
  await api.delete(`/documents/${id}`);
}

export async function uploadNewVersion(id: string, file: File, changeNotes?: string) {
  const formData = new FormData();
  formData.append('file', file);
  if (changeNotes) formData.append('changeNotes', changeNotes);
  const { data } = await api.post<ApiResponse<DocumentVersion>>(`/documents/${id}/versions`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

export async function listVersions(id: string) {
  const { data } = await api.get<ApiResponse<DocumentVersion[]>>(`/documents/${id}/versions`);
  return data.data;
}

export async function rollbackVersion(id: string, versionId: string) {
  const { data } = await api.post<ApiResponse<DocumentVersion>>(
    `/documents/${id}/versions/${versionId}/rollback`
  );
  return data.data;
}

export async function trackDownload(id: string) {
  const { data } = await api.post<ApiResponse<{ fileUrl: string }>>(`/documents/${id}/download`);
  return data.data;
}
