import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Trash2, Building2 } from 'lucide-react';
import { listDepartments, createDepartment, deleteDepartment } from '../services/masterDataApi';

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const { data: departments, isLoading } = useQuery({ queryKey: ['departments'], queryFn: listDepartments });

  const createMutation = useMutation({
    mutationFn: () => createDepartment({ name, code: code.toUpperCase() }),
    onSuccess: () => {
      toast.success('Department created');
      setName('');
      setCode('');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
    onError: () => toast.error('Failed to create department'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDepartment(id),
    onSuccess: () => {
      toast.success('Department removed');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Departments</h2>
        <p className="text-sm text-slate-500">Manage academic and administrative departments</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Add Department</h3>
        <div className="flex flex-wrap gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Department name"
            className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Short code (e.g. CSE)"
            className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            disabled={!name || !code || createMutation.isPending}
            onClick={() => createMutation.mutate()}
            className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {departments?.map((d) => (
            <div key={d.id} className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium text-slate-800">{d.name}</p>
                  <p className="text-xs text-slate-400">
                    {d.code} · {d._count?.documents ?? 0} documents · {d._count?.users ?? 0} users
                  </p>
                </div>
              </div>
              <button onClick={() => deleteMutation.mutate(d.id)} className="text-slate-400 hover:text-red-500">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
