import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Search, Plus, FileText, Eye, Download, Building2 } from 'lucide-react';
import { searchDocuments } from '../services/documentApi';
import { listCategories, listDepartments } from '../services/masterDataApi';
import { usePermissions } from '../hooks/usePermissions';

const STATUS_STYLES: Record<string, string> = {
  PUBLISHED: 'bg-emerald-100 text-emerald-700',
  DRAFT: 'bg-amber-100 text-amber-700',
  ARCHIVED: 'bg-slate-200 text-slate-600',
};

export function DocumentsPage() {
  const { canEditDocuments } = usePermissions();
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: listCategories });
  const { data: departments } = useQuery({ queryKey: ['departments'], queryFn: listDepartments });

  const { data, isLoading } = useQuery({
    queryKey: ['documents', { q, categoryId, departmentId, status, page }],
    queryFn: () =>
      searchDocuments({
        q: q || undefined,
        categoryId: categoryId || undefined,
        departmentId: departmentId || undefined,
        status: status || undefined,
        page,
        limit: 12,
      }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Documents</h2>
          <p className="text-sm text-slate-500">Browse SOPs, policies, notices, and institutional records</p>
        </div>
        {canEditDocuments && (
          <Link
            to="/documents/upload"
            className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" /> Upload Document
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search title, keywords, tags…"
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-primary-500 focus:outline-none"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setPage(1);
            setCategoryId(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={departmentId}
          onChange={(e) => {
            setPage(1);
            setDepartmentId(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Departments</option>
          {departments?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading documents…</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.data?.map((doc) => (
            <Link
              key={doc.id}
              to={`/documents/${doc.id}`}
              className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:shadow-md"
            >
              <div className="mb-3 flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                  <FileText className="h-5 w-5" />
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[doc.status]}`}>
                  {doc.status}
                </span>
              </div>
              <h3 className="mb-1 line-clamp-2 font-semibold text-slate-800 group-hover:text-primary-700">
                {doc.title}
              </h3>
              {doc.description && (
                <p className="mb-3 line-clamp-2 text-xs text-slate-500">{doc.description}</p>
              )}
              <div className="mt-auto flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" /> {doc.department?.name ?? 'General'}
                </span>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" /> {doc.viewCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <Download className="h-3.5 w-3.5" /> {doc.downloadCount}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {data?.data?.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-400">
          No documents found matching your filters.
        </div>
      )}

      {data?.pagination && data.pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: data.pagination.totalPages }, (_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`h-8 w-8 rounded-lg text-sm ${
                page === i + 1 ? 'bg-primary-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
