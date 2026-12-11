import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchOrganizationAnalytics, fetchPlatformAnalytics } from '../services/analyticsService';
import LoadingState from '../components/LoadingState';

const PIE_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b'];

export default function AnalyticsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [barSeries, setBarSeries] = useState([]);
  const [pieData, setPieData] = useState([]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      if (user.role === 'SUPER_ADMIN') {
        const res = await fetchPlatformAnalytics();
        setBarSeries(res.growthSeries || []);
        setPieData(res.orgTypeBreakdown || []);
      } else {
        const res = await fetchOrganizationAnalytics();
        setBarSeries(res.weeklyActivity || []);
        setPieData(res.departmentDistribution || []);
      }
    } catch (err) {
      addToast(err.message, 'error', 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [user.role, addToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const isSuperAdmin = user.role === 'SUPER_ADMIN';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isSuperAdmin
              ? 'Platform-wide API traffic, tenant mix, and growth metrics.'
              : `Tenant-scoped workforce and usage insights for ${user.tenantName}.`}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAnalytics}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Metrics
        </button>
      </div>

      {loading ? (
        <LoadingState rows={6} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              {isSuperAdmin ? 'Monthly API Gateway Requests' : 'Weekly Tenant Logins'}
            </h2>
            <p className="text-xs text-slate-500">
              {isSuperAdmin ? 'Within 1M/month Free Tier budget' : 'Scoped to your organization'}
            </p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barSeries} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey={isSuperAdmin ? 'month' : 'day'}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Bar
                    dataKey={isSuperAdmin ? 'apiCalls' : 'logins'}
                    name={isSuperAdmin ? 'API Calls' : 'Logins'}
                    fill="#4f46e5"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              {isSuperAdmin ? 'Tenants by Industry Type' : 'Headcount by Department'}
            </h2>
            <p className="text-xs text-slate-500">Live distribution breakdown</p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-slate-600">
              {pieData.map((item, idx) => (
                <div key={item.name} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span>
                    {item.name} ({item.value})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
