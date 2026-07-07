import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FolderTree,
  Building2,
  Users,
  ScrollText,
  Menu,
  X,
  LogOut,
  Bell,
  GraduationCap,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';
import { NotificationBell } from '../components/NotificationBell';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: null },
  { to: '/documents', label: 'Documents', icon: FileText, roles: null },
  { to: '/categories', label: 'Categories', icon: FolderTree, roles: ['SUPER_ADMIN', 'DEPARTMENT_ADMIN'] },
  { to: '/departments', label: 'Departments', icon: Building2, roles: ['SUPER_ADMIN'] },
  { to: '/users', label: 'Users', icon: Users, roles: ['SUPER_ADMIN'] },
  { to: '/audit-logs', label: 'Audit Logs', icon: ScrollText, roles: ['SUPER_ADMIN', 'DEPARTMENT_ADMIN'] },
];

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { role } = usePermissions();

  const visibleItems = navItems.filter((item) => !item.roles || (role && item.roles.includes(role)));

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 w-64 transform bg-primary-950 text-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center gap-2 px-6 py-5 border-b border-white/10">
          <GraduationCap className="h-8 w-8 text-primary-300" />
          <div>
            <p className="font-bold leading-tight">Gateway Docs</p>
            <p className="text-xs text-primary-200 leading-tight">Gateway Group of Institutions</p>
          </div>
        </div>

        <nav className="mt-4 flex flex-col gap-1 px-3">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-primary-600 text-white' : 'text-primary-100 hover:bg-white/10'
                )
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 w-full border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold">
              {user?.firstName?.[0]}
              {user?.lastName?.[0]}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="truncate text-xs text-primary-300">{user?.role.replace('_', ' ')}</p>
            </div>
            <button onClick={logout} title="Logout" className="text-primary-200 hover:text-white">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:px-6">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-6 w-6 text-slate-600" />
          </button>
          <h1 className="hidden text-lg font-semibold text-slate-800 lg:block">
            Institutional Document Management
          </h1>
          <div className="flex items-center gap-4">
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
