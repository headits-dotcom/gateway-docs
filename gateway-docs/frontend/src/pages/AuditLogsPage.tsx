import { useQuery } from '@tanstack/react-query';
import { fetchAuditLogs } from '../services/masterDataApi';

export function AuditLogsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['audit-logs'], queryFn: () => fetchAuditLogs({ limit: 100 }) });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Audit Logs</h2>
        <p className="text-sm text-slate-500">Complete trail of sensitive actions across the system</p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">IP Address</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : (
              data?.data.map((log: any) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-slate-700">
                    {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{log.action.replace('_', ' ')}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {log.entityType ? `${log.entityType} (${log.entityId?.slice(0, 8)}…)` : '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-400">{log.ipAddress ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
