import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, PauseCircle, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { fetchActivityLogs, fetchPlatformAnalytics } from '../../services/analyticsService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import LoadingState from '../../components/LoadingState';

export default function SuperAdminDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchPlatformAnalytics(), fetchActivityLogs()])
      .then(([analyticsData, logsData]) => {
        setAnalytics(analyticsData);
        setLogs(logsData.logs || []);
      })
      .catch((err) => addToast(err.message, 'error', 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [addToast]);

  if (loading || !analytics) {
    return <LoadingState rows={6} />;
  }

  const { summary, recentRegistrations, growthSeries } = analytics;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Welcome, {user?.name || 'Rajan'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Platform overview — multi-tenant health, organization registrations, and activity across ap-south-1.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Organizations"
          value={summary.totalOrganizations}
          subtitle="Registered tenants"
          icon={Building2}
          tone="indigo"
        />
        <StatCard
          title="Active Tenants"
          value={summary.activeOrganizations}
          subtitle={`${Math.round((summary.activeOrganizations / Math.max(1, summary.totalOrganizations)) * 100)}% operational`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Suspended Tenants"
          value={summary.suspendedOrganizations}
          subtitle="Blocked at API layer"
          icon={PauseCircle}
          tone="rose"
        />
        <StatCard
          title="Total Platform Users"
          value={summary.totalUsers}
          subtitle="Across all tenants"
          icon={Users}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Platform Growth & Active Users</h2>
              <p className="text-xs text-slate-500">6-month tenant user adoption trend</p>
            </div>
            <Badge value="INFO" label="Live API" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="indigoFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="activeUsers"
                  name="Active Users"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  fill="url(#indigoFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">Recent Registrations</h2>
          <p className="text-xs text-slate-500">Latest onboarded organizations</p>
          <div className="mt-4 space-y-3">
            {recentRegistrations.slice(0, 4).map((org) => (
              <div key={org.tenantId} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{org.name}</p>
                  <p className="text-xs text-slate-500">
                    {org.type} · {org.employeeCount || 0} users
                  </p>
                </div>
                <Badge value={org.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">Recent Platform Activity</h2>
        <div className="mt-3 divide-y divide-slate-100">
          {logs.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">No platform activity recorded yet.</p>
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
