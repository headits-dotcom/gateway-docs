import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download, QrCode, History, CheckCircle2, Archive, RotateCcw, UploadCloud } from 'lucide-react';
import {
  getDocument,
  publishDocument,
  archiveDocument,
  restoreDocument,
  trackDownload,
  listVersions,
  uploadNewVersion,
  rollbackVersion,
} from '../services/documentApi';
import { usePermissions } from '../hooks/usePermissions';

export function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { canPublish, canEditDocuments } = usePermissions();
  const [showVersions, setShowVersions] = useState(false);
  const [newVersionFile, setNewVersionFile] = useState<File | null>(null);
  const [changeNotes, setChangeNotes] = useState('');

  const { data: doc, isLoading } = useQuery({
    queryKey: ['document', id],
    queryFn: () => getDocument(id!),
    enabled: !!id,
  });

  const { data: versions } = useQuery({
    queryKey: ['document-versions', id],
    queryFn: () => listVersions(id!),
    enabled: showVersions && !!id,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['document', id] });
    queryClient.invalidateQueries({ queryKey: ['document-versions', id] });
  };

  const publishMutation = useMutation({
    mutationFn: () => publishDocument(id!),
    onSuccess: () => {
      toast.success('Document published');
      invalidate();
    },
  });
  const archiveMutation = useMutation({
    mutationFn: () => archiveDocument(id!),
    onSuccess: () => {
      toast.success('Document archived');
      invalidate();
    },
  });
  const restoreMutation = useMutation({
    mutationFn: () => restoreDocument(id!),
    onSuccess: () => {
      toast.success('Document restored to draft');
      invalidate();
    },
  });
  const versionMutation = useMutation({
    mutationFn: () => uploadNewVersion(id!, newVersionFile!, changeNotes),
    onSuccess: () => {
      toast.success('New version uploaded');
      setNewVersionFile(null);
      setChangeNotes('');
      invalidate();
    },
  });
  const rollbackMutation = useMutation({
    mutationFn: (versionId: string) => rollbackVersion(id!, versionId),
    onSuccess: () => {
      toast.success('Rolled back successfully');
      invalidate();
    },
  });

  const handleDownload = async () => {
    if (!doc?.currentVersion) return;
    await trackDownload(doc.id);
    window.open(doc.currentVersion.fileUrl, '_blank');
  };

  if (isLoading || !doc) return <p className="text-sm text-slate-500">Loading document…</p>;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{doc.title}</h2>
              <p className="text-sm text-slate-500">{doc.description}</p>
            </div>
            <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
              {doc.status}
            </span>
          </div>

          {doc.currentVersion?.mimeType === 'application/pdf' ? (
            <iframe
              title="Document viewer"
              src={doc.currentVersion.fileUrl}
              className="h-[600px] w-full rounded-lg border border-slate-200"
            />
          ) : (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-300 text-sm text-slate-400">
              Preview not available for this file type — please download to view.
            </div>
          )}

          {doc.needsOcr && (
            <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              This file appears to be a scanned document with no extractable text layer, so it may not
              appear in full-text search results until OCR processing is applied.
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
            >
              <Download className="h-4 w-4" /> Download
            </button>
            <button
              onClick={() => setShowVersions((v) => !v)}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <History className="h-4 w-4" /> Version History
            </button>

            {canPublish && doc.status !== 'PUBLISHED' && (
              <button
                onClick={() => publishMutation.mutate()}
                className="flex items-center gap-2 rounded-lg border border-emerald-300 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
              >
                <CheckCircle2 className="h-4 w-4" /> Publish
              </button>
            )}
            {canPublish && doc.status !== 'ARCHIVED' && (
              <button
                onClick={() => archiveMutation.mutate()}
                className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <Archive className="h-4 w-4" /> Archive
              </button>
            )}
            {canPublish && doc.status === 'ARCHIVED' && (
              <button
                onClick={() => restoreMutation.mutate()}
                className="flex items-center gap-2 rounded-lg border border-amber-300 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50"
              >
                <RotateCcw className="h-4 w-4" /> Restore
              </button>
            )}
          </div>

          {showVersions && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-700">Version History</h3>
              <div className="space-y-2">
                {versions?.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-700">
                        v{v.versionNumber} — {v.fileName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {v.uploadedBy ? `${v.uploadedBy.firstName} ${v.uploadedBy.lastName}` : ''} ·{' '}
                        {new Date(v.createdAt).toLocaleString()}
                      </p>
                      {v.changeNotes && <p className="text-xs text-slate-500">{v.changeNotes}</p>}
                    </div>
                    {doc.currentVersion?.id !== v.id && canPublish && (
                      <button
                        onClick={() => rollbackMutation.mutate(v.id)}
                        className="text-xs font-medium text-primary-600 hover:underline"
                      >
                        Rollback to this
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {canEditDocuments && (
                <div className="mt-4 space-y-2 rounded-lg border border-dashed border-slate-300 p-4">
                  <p className="text-sm font-medium text-slate-700">Upload New Version</p>
                  <input
                    type="file"
                    onChange={(e) => setNewVersionFile(e.target.files?.[0] ?? null)}
                    className="text-sm"
                  />
                  <input
                    value={changeNotes}
                    onChange={(e) => setChangeNotes(e.target.value)}
                    placeholder="What changed in this version?"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    disabled={!newVersionFile || versionMutation.isPending}
                    onClick={() => versionMutation.mutate()}
                    className="flex items-center gap-2 rounded-lg bg-primary-600 px-3 py-1.5 text-sm text-white disabled:opacity-50"
                  >
                    <UploadCloud className="h-4 w-4" /> Upload Version
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <QrCode className="h-4 w-4" /> Scan to Access
          </h3>
          {doc.qrCodeUrl ? (
            <img src={doc.qrCodeUrl} alt="Document QR code" className="mx-auto w-40" />
          ) : (
            <p className="text-xs text-slate-400">QR code not yet generated.</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm">
          <h3 className="mb-3 font-semibold text-slate-700">Details</h3>
          <dl className="space-y-2 text-slate-600">
            <div className="flex justify-between">
              <dt>Category</dt>
              <dd>{doc.category?.name ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Department</dt>
              <dd>{doc.department?.name ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Views</dt>
              <dd>{doc.viewCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Downloads</dt>
              <dd>{doc.downloadCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Uploaded by</dt>
              <dd>
                {doc.uploadedBy?.firstName} {doc.uploadedBy?.lastName}
              </dd>
            </div>
          </dl>
          {doc.tags?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {doc.tags.map(({ tag }) => (
                <span key={tag.id} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                  #{tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
