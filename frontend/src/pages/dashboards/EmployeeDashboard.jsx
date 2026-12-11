import { useEffect, useState } from 'react';
import { Bell, Building2, ShieldCheck, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchActivityLogs, fetchOrganizationAnalytics } from '../../services/analyticsService';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import LoadingState from '../../components/LoadingState';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [summary, setSummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchOrganizationAnalytics(), fetchActivityLogs()])
      .then(([orgData, logsData]) => {
        setSummary(orgData.summary);
        setLogs(logsData.logs || []);
      })
      .catch((err) => addToast(err.message, 'error', 'Failed to load workspace'))
      .finally(() => setLoading(false));
  }, [addToast]);

  if (loading || !summary) {
    return <LoadingState rows={5} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Welcome back, {user.name}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your personal workspace inside <span className="font-medium text-slate-700">{user.tenantName}</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Your Role"
          value="Employee"
          subtitle="Standard tenant access"
          icon={UserCheck}
          tone="indigo"
        />
        <StatCard
          title="Department"
          value={user.department}
          subtitle={user.designation}
          icon={Building2}
          tone="emerald"
        />
        <StatCard
          title="Team Directory"
          value={summary.totalEmployees}
          subtitle="Members in your org"
          icon={ShieldCheck}
          tone="slate"
        />
        <StatCard
          title="Notifications"
          value={logs.length}
          subtitle="Recent org updates"
          icon={Bell}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">Personal Profile Summary</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Full Name</dt>
              <dd className="font-medium text-slate-900">{user.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{user.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Organization</dt>
              <dd className="font-medium text-slate-900">{user.tenantName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Tenant ID</dt>
              <dd className="font-mono text-xs text-indigo-600">{user.tenantId}</dd>
            </div>
          </dl>
          <Link
            to="/profile"
            className="mt-5 inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Edit Personal Profile
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">Organization Notifications & Updates</h2>
          <p className="text-xs text-slate-500">Events scoped strictly to {user.tenantName}</p>
          <div className="mt-4 divide-y divide-slate-100">
            {logs.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">No recent notifications for your organization.</p>
            ) : (
              logs.slice(0, 5).map((log) => (
                <div key={log.recordId} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5">
                    <Badge value={log.severity} />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{log.action}</p>
                      <p className="text-xs text-slate-500">{log.resource}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {new Date(log.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
