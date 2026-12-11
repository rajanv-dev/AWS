import { useCallback, useEffect, useState } from 'react';
import { Download, FileText, Plus, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  deleteFileApi,
  fetchFiles,
  getDownloadUrlApi,
  requestUploadUrlApi
} from '../services/fileService';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import LoadingState from '../components/LoadingState';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function FilesPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isOrgAdmin = user.role === 'ORG_ADMIN';

  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchFiles({ search });
      setFiles(data.files || []);
    } catch (err) {
      addToast(err.message, 'error', 'Failed to load files');
    } finally {
      setLoading(false);
    }
  }, [search, addToast]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      addToast('Please select a file to upload.', 'error', 'Validation Error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await requestUploadUrlApi({
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'application/octet-stream',
        fileSize: selectedFile.size || 1024
      });
      addToast(
        `Registered ${res.file.fileName} (S3 key: ${res.file.s3Key})`,
        'success',
        'Upload URL Issued'
      );
      setModalOpen(false);
      setSelectedFile(null);
      await loadFiles();
    } catch (err) {
      addToast(err.message, 'error', 'Upload Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (file) => {
    try {
      const res = await getDownloadUrlApi(file.recordId);
      addToast(
        `Issued 5-min temporary link for ${file.fileName}`,
        'info',
        'Pre-signed Download Ready'
      );
      console.info('[Pre-signed Download URL]', res.downloadUrl);
    } catch (err) {
      addToast(err.message, 'error', 'Download Failed');
    }
  };

  const handleDelete = async (file) => {
    try {
      await deleteFileApi(file.recordId);
      addToast(`Deleted ${file.fileName}`, 'warning', 'File Deleted');
      await loadFiles();
    } catch (err) {
      addToast(err.message, 'error', 'Delete Failed');
    }
  };

  const columns = [
    {
      key: 'fileName',
      label: 'Document',
      render: (file) => (
        <div className="flex items-center gap-2.5">
          <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
          <div>
            <p className="font-medium text-slate-900">{file.fileName}</p>
            <p className="font-mono text-[11px] text-slate-400">{file.s3Key}</p>
          </div>
        </div>
      )
    },
    {
      key: 'fileSize',
      label: 'Size',
      cellClassName: 'tabular-nums text-xs',
      render: (file) => formatBytes(file.fileSize)
    },
    { key: 'uploadedBy', label: 'Uploaded By', cellClassName: 'text-xs' },
    {
      key: 'createdAt',
      label: 'Uploaded',
      cellClassName: 'text-xs text-slate-500 tabular-nums',
      render: (file) => new Date(file.createdAt).toLocaleDateString()
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (file) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleDownload(file)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
            title="Generate temporary download link"
          >
            <Download className="h-4 w-4" />
          </button>
          {isOrgAdmin && (
            <button
              type="button"
              onClick={() => handleDelete(file)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              title="Delete file"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Organization Files</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tenant-isolated S3 document storage for <span className="font-medium text-slate-700">{user.tenantName}</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Upload Document
        </button>
      </div>

      {loading ? (
        <LoadingState rows={4} />
      ) : (
        <DataTable
          columns={columns}
          data={files}
          searchQuery={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search files by name..."
          page={page}
          pageSize={5}
          onPageChange={setPage}
          emptyTitle="No files uploaded yet"
          emptyDescription="Upload documents up to 5 MB; files are stored privately under your tenant prefix."
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Upload Document"
        subtitle={`Max 5 MB · Scoped to tenants/${user.tenantId}/`}
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-6 cursor-pointer hover:border-indigo-400">
            <Upload className="h-6 w-6 text-indigo-600" />
            <span className="mt-2 text-sm font-medium text-slate-700">
              {selectedFile ? selectedFile.name : 'Choose a file (PDF, PNG, DOCX, CSV)'}
            </span>
            <span className="mt-1 text-xs text-slate-400">
              {selectedFile ? formatBytes(selectedFile.size) : 'Maximum size: 5 MB'}
            </span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Requesting URL...' : 'Upload File'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
