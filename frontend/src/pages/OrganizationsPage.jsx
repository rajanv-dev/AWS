import { useCallback, useEffect, useState } from 'react';
import { Edit2, PauseCircle, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createOrganizationApi,
  deleteOrganizationApi,
  fetchOrganizations,
  updateOrganizationApi,
  updateOrganizationStatusApi
} from '../services/organizationService';
import DataTable from '../components/DataTable';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import LoadingState from '../components/LoadingState';

const EMPTY_FORM = {
  name: '',
  type: 'College',
  domain: '',
  adminEmail: '',
  plan: 'Growth'
};

export default function OrganizationsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchOrganizations({ search, status: statusFilter });
      setOrganizations(data.organizations || []);
    } catch (err) {
      addToast(err.message, 'error', 'Failed to load organizations');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, addToast]);

  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN') {
      loadOrganizations();
    }
  }, [user?.role, loadOrganizations]);

  if (user.role !== 'SUPER_ADMIN') {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Access Restricted: Only <span className="font-semibold">SUPER_ADMIN</span> can manage platform organizations.
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingOrg(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (org) => {
    setEditingOrg(org);
    setForm({
      name: org.name,
      type: org.type,
      domain: org.domain || '',
      adminEmail: org.adminEmail || '',
      plan: org.plan
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.adminEmail.trim()) {
      const msg = 'Organization name and admin email are required.';
      setFormError(msg);
      addToast(msg, 'error', 'Validation Error');
      return;
    }
    setSubmitting(true);
    try {
      if (editingOrg) {
        await updateOrganizationApi(editingOrg.tenantId, form);
        addToast(`Updated ${form.name}`, 'success', 'Organization Updated');
      } else {
        const res = await createOrganizationApi(form);
        addToast(
          `Provisioned ${res.organization.name} (${res.organization.tenantId})`,
          'success',
          'Organization Created'
        );
      }
      setModalOpen(false);
      await loadOrganizations();
    } catch (err) {
      setFormError(err.message);
      addToast(err.message, 'error', 'Save Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (org) => {
    const nextStatus = org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await updateOrganizationStatusApi(org.tenantId, nextStatus);
      addToast(
        `${org.name} is now ${nextStatus}`,
        nextStatus === 'SUSPENDED' ? 'warning' : 'success',
        'Tenant Status Updated'
      );
      await loadOrganizations();
    } catch (err) {
      addToast(err.message, 'error', 'Status Update Failed');
    }
  };

  const handleDelete = async (org) => {
    try {
      await deleteOrganizationApi(org.tenantId);
      addToast(`Safely soft-deleted ${org.name}`, 'warning', 'Organization Deleted');
      await loadOrganizations();
    } catch (err) {
      addToast(err.message, 'error', 'Delete Failed');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Organization',
      render: (org) => (
        <div>
          <p className="font-medium text-slate-900">{org.name}</p>
          <p className="font-mono text-xs text-slate-500">{org.tenantId}</p>
        </div>
      )
    },
    { key: 'type', label: 'Type' },
    {
      key: 'plan',
      label: 'Plan',
      render: (org) => <Badge value={org.plan} />
    },
    {
      key: 'employeeCount',
      label: 'Users',
      cellClassName: 'tabular-nums font-medium'
    },
    {
      key: 'status',
      label: 'Status',
      render: (org) => <Badge value={org.status} />
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (org) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEditModal(org)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            title="Edit organization"
            aria-label={`Edit ${org.name}`}
          >
            <Edit2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleToggleStatus(org)}
            className={`rounded-lg p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              org.status === 'ACTIVE'
                ? 'text-slate-500 hover:bg-amber-50 hover:text-amber-600'
                : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'
            }`}
            title={org.status === 'ACTIVE' ? 'Suspend organization' : 'Activate organization'}
            aria-label={org.status === 'ACTIVE' ? `Suspend ${org.name}` : `Activate ${org.name}`}
          >
            {org.status === 'ACTIVE' ? <PauseCircle className="h-4 w-4" aria-hidden="true" /> : <PlayCircle className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => handleDelete(org)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            title="Delete organization"
            aria-label={`Delete ${org.name}`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Organizations</h1>
          <p className="mt-1 text-sm text-slate-500">
            Register tenants, generate unique tenant IDs, and manage tenant lifecycle status.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Register Organization
        </button>
      </div>

      {loading ? (
        <LoadingState rows={5} />
      ) : (
        <DataTable
          columns={columns}
          data={organizations}
          searchQuery={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search by name, tenant ID, or type..."
          page={page}
          pageSize={5}
          onPageChange={setPage}
          emptyTitle="No organizations match your filter"
          emptyDescription="Try clearing the search query or registering a new tenant."
          filterSlot={
            <select
              aria-label="Filter organizations by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="SUSPENDED">Suspended Only</option>
            </select>
          }
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingOrg ? 'Edit Organization' : 'Register New Organization'}
        subtitle={editingOrg ? `Tenant ID: ${editingOrg.tenantId}` : 'A unique tenant ID will be generated automatically.'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="org-name" className="block text-xs font-medium text-slate-700">
              Organization Name
            </label>
            <input
              id="org-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Horizon Medical Center"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="org-type" className="block text-xs font-medium text-slate-700">
                Organization Type
              </label>
              <select
                id="org-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="College">College</option>
                <option value="Hospital">Hospital</option>
                <option value="Software Company">Software Company</option>
              </select>
            </div>
            <div>
              <label htmlFor="org-plan" className="block text-xs font-medium text-slate-700">
                Plan Tier
              </label>
              <select
                id="org-plan"
                value={form.plan}
                onChange={(e) => setForm({ ...form, plan: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Starter">Starter</option>
                <option value="Growth">Growth</option>
                <option value="Enterprise">Enterprise</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="org-domain" className="block text-xs font-medium text-slate-700">
                Primary Domain
              </label>
              <input
                id="org-domain"
                type="text"
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                placeholder="e.g., horizonmed.org"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label htmlFor="org-admin-email" className="block text-xs font-medium text-slate-700">
                Admin Email
              </label>
              <input
                id="org-admin-email"
                type="email"
                required
                value={form.adminEmail}
                onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                placeholder="admin@horizonmed.org"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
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
              {submitting ? 'Saving...' : editingOrg ? 'Save Changes' : 'Create Organization'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
