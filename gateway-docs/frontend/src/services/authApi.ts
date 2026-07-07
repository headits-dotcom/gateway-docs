import { api } from './apiClient';
import { ApiResponse, AuthUser } from '../types';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export async function loginRequest(email: string, password: string) {
  const { data } = await api.post<ApiResponse<LoginResponse>>('/auth/login', { email, password });
  return data.data;
}

export async function logoutRequest(refreshToken: string | null) {
  await api.post('/auth/logout', { refreshToken });
}

export async function fetchMe() {
  const { data } = await api.get<ApiResponse<AuthUser>>('/auth/me');
  return data.data;
}

export async function changePasswordRequest(currentPassword: string, newPassword: string) {
  const { data } = await api.post<ApiResponse<null>>('/auth/change-password', {
    currentPassword,
    newPassword,
  });
  return data;
}
