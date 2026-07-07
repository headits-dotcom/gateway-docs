import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../context/authStore';
import { Role } from '../types';

export function ProtectedRoute({ allowedRoles }: { allowedRoles?: Role[] }) {
  const { accessToken, user } = useAuthStore();

  if (!accessToken) return <Navigate to="/login" replace />;
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
