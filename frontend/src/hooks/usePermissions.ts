import { useAuthStore } from '../context/authStore';
import { Role } from '../types';

const ADMIN_ROLES: Role[] = ['SUPER_ADMIN', 'DEPARTMENT_ADMIN'];
const EDITOR_ROLES: Role[] = ['SUPER_ADMIN', 'DEPARTMENT_ADMIN', 'FACULTY'];

export function usePermissions() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  return {
    role,
    isSuperAdmin: role === 'SUPER_ADMIN',
    isAdmin: role ? ADMIN_ROLES.includes(role) : false,
    canEditDocuments: role ? EDITOR_ROLES.includes(role) : false,
    canManageUsers: role === 'SUPER_ADMIN',
    canManageDepartments: role === 'SUPER_ADMIN',
    canPublish: role ? ADMIN_ROLES.includes(role) : false,
  };
}
