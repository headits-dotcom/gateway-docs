import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UploadCloud } from 'lucide-react';
import { createDocument } from '../services/documentApi';
import { listCategories, listDepartments } from '../services/masterDataApi';

interface UploadForm {
  title: string;
  description?: string;
  keywords?: string;
  categoryId?: string;
  departmentId?: string;
  tags?: string;
  isConfidential?: boolean;
}

export function UploadDocumentPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const { register, handleSubmit } = useForm<UploadForm>();

  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: listCategories });
  const { data: departments } = useQuery({ queryKey: ['departments'], queryFn: listDepartments });

  const mutation = useMutation({
    mutationFn: (formData: FormData) => createDocument(formData),
    onSuccess: (doc) => {
      toast.success('Document uploaded successfully');
      navigate(`/documents/${doc.id}`);
    },
    onError: () => toast.error('Failed to upload document'),
  });

  const onSubmit = (values: UploadForm) => {
    if (!file) {
      toast.error('Please select a file to upload');
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', values.title);
    if (values.description) formData.append('description', values.description);
    if (values.keywords) formData.append('keywords', values.keywords);
    if (values.categoryId) formData.append('categoryId', values.categoryId);
    if (values.departmentId) formData.append('departmentId', values.departmentId);
    if (values.tags) {
      values.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((t) => formData.append('tags[]', t));
    }
    formData.append('isConfidential', String(!!values.isConfidential));
    mutation.mutate(formData);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h2 className="mb-1 text-2xl font-bold text-slate-900">Upload Document</h2>
      <p className="mb-6 text-sm text-slate-500">Add a new institutional document to the repository</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-8 text-center hover:border-primary-400">
          <UploadCloud className="h-10 w-10 text-slate-400" />
          <span className="text-sm font-medium text-slate-600">
            {file ? file.name : 'Click to select a PDF or document file'}
          </span>
          <span className="text-xs text-slate-400">PDF, DOC, DOCX, XLS, XLSX up to 50MB</span>
          <input
            type="file"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            accept=".pdf,.doc,.docx,.xls,.xlsx"
          />
        </label>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Title</label>
          <input
            {...register('title', { required: true })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="e.g. Student Attendance Policy 2026"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
          <textarea
            {...register('description')}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Brief summary of this document"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
            <select {...register('categoryId')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">Select category</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Department</label>
            <select {...register('departmentId')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">Select department</option>
              {departments?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Keywords</label>
          <input
            {...register('keywords')}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Comma separated keywords for search"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Tags</label>
          <input
            {...register('tags')}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="e.g. naac, hr, 2026"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register('isConfidential')} className="rounded" />
          Mark as confidential
        </label>

        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full rounded-lg bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
        >
          {mutation.isPending ? 'Uploading…' : 'Upload Document'}
        </button>
      </form>
    </div>
  );
}
