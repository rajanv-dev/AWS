import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createEmployeeApi,
  deleteEmployeeApi,
  fetchEmployees,
  updateEmployeeApi
} from '../services/employeeService';
import DataTable from '../components/DataTable';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import LoadingState from '../components/LoadingState';

const EMPTY_FORM = {
  name: '',
  email: '',
  department: 'Computer Science',
  designation: '',
  role: 'EMPLOYEE'
};

export default function EmployeesPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const isOrgAdmin = user.role === 'ORG_ADMIN';

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchEmployees({ search, department: deptFilter });
      setEmployees(data.employees || []);
    } catch (err) {
      addToast(err.message, 'error', 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, addToast]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const departments = useMemo(
    () => [...new Set(employees.map((e) => e.department))],
    [employees]
  );

  const openCreateModal = () => {
    setEditingEmp(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (emp) => {
    setEditingEmp(emp);
    setForm({
      name: emp.name,
      email: emp.email,
      department: emp.department,
      designation: emp.designation,
      role: emp.role
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.email.trim()) {
      const msg = 'Employee name and email are required.';
      setFormError(msg);
      addToast(msg, 'error', 'Validation Error');
      return;
    }
    setSubmitting(true);
    try {
      if (editingEmp) {
        await updateEmployeeApi(editingEmp.recordId, form);
        addToast(`Updated ${form.name}`, 'success', 'Employee Updated');
      } else {
        await createEmployeeApi(form);
        addToast(`Added ${form.name} to ${user.tenantName}`, 'success', 'Employee Added');
      }
      setModalOpen(false);
      await loadEmployees();
    } catch (err) {
      setFormError(err.message);
      addToast(err.message, 'error', 'Save Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (emp) => {
    try {
      await deleteEmployeeApi(emp.recordId);
      addToast(`Removed ${emp.name} from directory`, 'warning', 'Employee Removed');
      await loadEmployees();
    } catch (err) {
      addToast(err.message, 'error', 'Delete Failed');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Employee',
      render: (emp) => (
        <div>
          <p className="font-medium text-slate-900">{emp.name}</p>
          <p className="text-xs text-slate-500">{emp.email}</p>
        </div>
      )
    },
    { key: 'department', label: 'Department' },
    { key: 'designation', label: 'Designation' },
    {
      key: 'role',
      label: 'Role',
      render: (emp) => <Badge value={emp.role} />
    },
    {
      key: 'status',
      label: 'Status',
      render: (emp) => <Badge value={emp.status} />
    },
    ...(isOrgAdmin
      ? [
          {
            key: 'actions',
            label: 'Actions',
            headerClassName: 'text-right',
            cellClassName: 'text-right',
            render: (emp) => (
              <div className="inline-flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(emp)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  title="Edit employee"
                  aria-label={`Edit ${emp.name}`}
                >
                  <Edit2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(emp)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  title="Delete employee"
                  aria-label={`Delete ${emp.name}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )
          }
        ]
      : [])
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Employees</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tenant-isolated directory for <span className="font-medium text-slate-700">{user.tenantName}</span>.
          </p>
        </div>
        {isOrgAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add Employee
          </button>
        )}
      </div>

      {loading ? (
        <LoadingState rows={5} />
      ) : (
        <DataTable
          columns={columns}
          data={employees}
          searchQuery={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search employees by name, email, or title..."
          page={page}
          pageSize={5}
          onPageChange={setPage}
          emptyTitle="No employees found"
          emptyDescription="No records match your current search or department filter."
          filterSlot={
            <select
              aria-label="Filter employees by department"
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          }
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEmp ? 'Edit Employee' : 'Add New Employee'}
        subtitle={`Scoped to tenant: ${user.tenantId}`}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="emp-name" className="block text-xs font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="emp-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Dr. Neha Patil"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label htmlFor="emp-email" className="block text-xs font-medium text-slate-700">
                Email
              </label>
              <input
                id="emp-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="neha.p@sxit.edu.in"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="emp-department" className="block text-xs font-medium text-slate-700">
                Department
              </label>
              <input
                id="emp-department"
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="e.g., Computer Science"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label htmlFor="emp-designation" className="block text-xs font-medium text-slate-700">
                Designation
              </label>
              <input
                id="emp-designation"
                type="text"
                required
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                placeholder="e.g., Assistant Professor"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
          <div>
            <label htmlFor="emp-role" className="block text-xs font-medium text-slate-700">
              Assigned Role
            </label>
            <select
              id="emp-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="EMPLOYEE">EMPLOYEE</option>
              <option value="ORG_ADMIN">ORG_ADMIN</option>
            </select>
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
              {submitting ? 'Saving...' : editingEmp ? 'Save Changes' : 'Add Employee'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
