import { useQuery } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { FileText, CheckCircle2, Archive, Users, Building2, FolderTree, ScanLine } from 'lucide-react';
import { fetchDashboardStats } from '../services/masterDataApi';
import { StatCard } from '../components/StatCard';

const COLORS = ['#3366ff', '#5c8cff', '#8fb4ff', '#1f47e6', '#182f8f', '#0f1a45', '#bcd2ff'];

export function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard-stats'], queryFn: fetchDashboardStats });

  if (isLoading || !data) {
    return <div className="p-6 text-slate-500">Loading dashboard…</div>;
  }

  const { summary, documentsByCategory, documentsByDepartment, recentActivity } = data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
        <p className="text-sm text-slate-500">Overview of institutional documents and activity</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={FileText} label="Total Documents" value={summary.totalDocuments} color="bg-primary-600" />
        <StatCard icon={CheckCircle2} label="Published" value={summary.publishedCount} color="bg-emerald-600" />
        <StatCard icon={Archive} label="Archived" value={summary.archivedCount} color="bg-slate-500" />
        <StatCard icon={Users} label="Active Users" value={summary.totalUsers} color="bg-amber-600" />
        <StatCard icon={Building2} label="Departments" value={summary.totalDepartments} color="bg-indigo-600" />
        <StatCard icon={FolderTree} label="Categories" value={summary.totalCategories} color="bg-rose-600" />
        <StatCard icon={ScanLine} label="Needs OCR Review" value={summary.needsOcrCount} color="bg-orange-600" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-4 font-semibold text-slate-800">Documents by Category</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={documentsByCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={70} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#3366ff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-4 font-semibold text-slate-800">Documents by Department</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={documentsByDepartment}
                dataKey="count"
                nameKey="name"
                outerRadius={100}
                label={(entry) => entry.name}
              >
                {documentsByDepartment.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="mb-4 font-semibold text-slate-800">Recent Activity</h3>
        <div className="divide-y divide-slate-100">
          {recentActivity.map((log: any) => (
            <div key={log.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <span className="font-medium text-slate-700">
                  {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'}
                </span>{' '}
                <span className="text-slate-500">{log.action.toLowerCase().replace('_', ' ')}</span>{' '}
                {log.entityType && <span className="text-slate-400">({log.entityType})</span>}
              </div>
              <span className="text-xs text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
