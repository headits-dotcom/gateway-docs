import { api } from './apiClient';
import { ApiResponse, Category, Department, NotificationItem } from '../types';

// --- Departments ---
export async function listDepartments() {
  const { data } = await api.get<ApiResponse<Department[]>>('/departments');
  return data.data;
}
export async function createDepartment(payload: { name: string; code: string; description?: string }) {
  const { data } = await api.post<ApiResponse<Department>>('/departments', payload);
  return data.data;
}
export async function updateDepartment(id: string, payload: Partial<Department>) {
  const { data } = await api.patch<ApiResponse<Department>>(`/departments/${id}`, payload);
  return data.data;
}
export async function deleteDepartment(id: string) {
  await api.delete(`/departments/${id}`);
}

// --- Categories ---
export async function listCategories() {
  const { data } = await api.get<ApiResponse<Category[]>>('/categories');
  return data.data;
}
export async function createCategory(payload: { name: string; description?: string; parentId?: string }) {
  const { data } = await api.post<ApiResponse<Category>>('/categories', payload);
  return data.data;
}
export async function updateCategory(id: string, payload: Partial<Category>) {
  const { data } = await api.patch<ApiResponse<Category>>(`/categories/${id}`, payload);
  return data.data;
}
export async function deleteCategory(id: string) {
  await api.delete(`/categories/${id}`);
}

// --- Users ---
export interface UserListItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  departmentId?: string | null;
  department?: { name: string; code: string } | null;
  lastLoginAt?: string | null;
  createdAt: string;
}
export async function listUsers(params: Record<string, unknown> = {}) {
  const { data } = await api.get<ApiResponse<UserListItem[]>>('/users', { params });
  return data;
}
export async function createUser(payload: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: string;
  departmentId?: string;
}) {
  const { data } = await api.post<ApiResponse<UserListItem>>('/users', payload);
  return data.data;
}
export async function updateUser(id: string, payload: Partial<UserListItem>) {
  const { data } = await api.patch<ApiResponse<UserListItem>>(`/users/${id}`, payload);
  return data.data;
}
export async function deactivateUser(id: string) {
  await api.delete(`/users/${id}`);
}

// --- Dashboard ---
export interface DashboardStats {
  summary: {
    totalDocuments: number;
    publishedCount: number;
    draftCount: number;
    archivedCount: number;
    needsOcrCount: number;
    totalDepartments: number;
    totalCategories: number;
    totalUsers: number;
  };
  recentDocuments: any[];
  topViewed: any[];
  documentsByCategory: { name: string; count: number }[];
  documentsByDepartment: { name: string; count: number }[];
  recentActivity: any[];
}
export async function fetchDashboardStats() {
  const { data } = await api.get<ApiResponse<DashboardStats>>('/dashboard/stats');
  return data.data;
}

// --- Notifications ---
export async function fetchNotifications() {
  const { data } = await api.get<ApiResponse<NotificationItem[]> & { unreadCount: number }>('/notifications');
  return data;
}
export async function markNotificationRead(id: string) {
  await api.post(`/notifications/${id}/read`);
}
export async function markAllNotificationsRead() {
  await api.post('/notifications/read-all');
}

// --- Audit Logs ---
export async function fetchAuditLogs(params: Record<string, unknown> = {}) {
  const { data } = await api.get('/audit-logs', { params });
  return data;
}
