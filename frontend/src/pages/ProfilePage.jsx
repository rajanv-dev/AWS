import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Badge from '../components/Badge';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState(user.name);
  const [department, setDepartment] = useState(user.department);
  const [designation, setDesignation] = useState(user.designation);

  useEffect(() => {
    setName(user.name);
    setDepartment(user.department);
    setDesignation(user.designation);
  }, [user]);

  const handleSave = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast('Name cannot be empty.', 'error', 'Validation Error');
      return;
    }
    updateProfile({ name, department, designation });
    addToast('Your profile details have been updated.', 'success', 'Profile Saved');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Profile & Security</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your personal details and inspect your verified tenant claims.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-2 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900">Personal Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Email Address</label>
              <input
                type="email"
                value={user.email}
                disabled
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>
          </div>
          <div className="pt-2">
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
            >
              Save Changes
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900">Tenant & Role Claims</h2>
          </div>
          <p className="text-xs text-slate-500">
            In production, these claims are signed by Amazon Cognito and cannot be modified by the client.
          </p>
          <dl className="space-y-3 border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Role</dt>
              <dd><Badge value={user.role} /></dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Tenant ID</dt>
              <dd className="font-mono font-semibold text-indigo-600">{user.tenantId}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Organization</dt>
              <dd className="font-medium text-slate-800">{user.tenantName}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">AWS Region</dt>
              <dd className="font-mono text-slate-700">ap-south-1</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
