import { useEffect, useState } from 'react';
import { Building2, FolderKanban, ShieldCheck, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchActivityLogs, fetchOrganizationAnalytics } from '../../services/analyticsService';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import LoadingState from '../../components/LoadingState';

export default function OrgAdminDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchOrganizationAnalytics(), fetchActivityLogs()])
      .then(([orgData, logsData]) => {
        setData(orgData);
        setLogs(logsData.logs || []);
      })
      .catch((err) => addToast(err.message, 'error', 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [addToast]);

  if (loading || !data) {
    return <LoadingState rows={6} />;
  }

  const { organization, summary, departmentDistribution, weeklyActivity } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Organization Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tenant-isolated overview for <span className="font-medium text-slate-700">{organization?.name}</span>.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs">
          <span className="text-slate-500">Tenant ID:</span>
          <code className="font-mono font-semibold text-indigo-600">{user.tenantId}</code>
          <Badge value={organization?.status || 'ACTIVE'} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Directory Employees"
          value={summary.totalEmployees}
          subtitle="Scoped to your tenant"
          icon={Users}
          tone="indigo"
        />
        <StatCard
          title="Departments"
          value={summary.departmentCount}
          subtitle="Active units"
          icon={FolderKanban}
          tone="emerald"
        />
        <StatCard
          title="Organization Plan"
          value={organization?.plan || 'Enterprise'}
          subtitle={`${summary.fileCount} stored files`}
          icon={Building2}
          tone="amber"
        />
        <StatCard
          title="Tenant Isolation"
          value="Enforced"
          subtitle="JWT claim-verified"
          icon={ShieldCheck}
          tone="slate"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">Employee Distribution by Department</h2>
          <p className="text-xs text-slate-500">Headcount across departments in {organization?.name}</p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="count" name="Employees" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">Weekly Organization Activity</h2>
          <p className="text-xs text-slate-500">Logins and record updates over the last 7 days</p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivity} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="logins" name="Logins" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="updates" name="Updates" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">Recent Organization Events</h2>
        <div className="mt-3 divide-y divide-slate-100">
          {logs.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">No recent events recorded for this tenant.</p>
          ) : (
            logs.slice(0, 5).map((log) => (
              <div key={log.recordId} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <Badge value={log.severity} />
                  <span className="text-sm font-medium text-slate-900">{log.action}</span>
                  <span className="text-xs text-slate-500">— {log.resource}</span>
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
