import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { fetchActivityLogs } from '../services/analyticsService';
import DataTable from '../components/DataTable';
import Badge from '../components/Badge';
import LoadingState from '../components/LoadingState';

export default function ActivityLogsPage() {
  const { addToast } = useToast();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchActivityLogs({ search, severity: severityFilter });
      setLogs(data.logs || []);
    } catch (err) {
      addToast(err.message, 'error', 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  }, [search, severityFilter, addToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const columns = [
    {
      key: 'severity',
      label: 'Severity',
      render: (log) => <Badge value={log.severity} />
    },
    {
      key: 'action',
      label: 'Event',
      render: (log) => <span className="font-mono text-xs font-semibold text-slate-900">{log.action}</span>
    },
    { key: 'resource', label: 'Details' },
    {
      key: 'actor',
      label: 'Actor',
      render: (log) => (
        <div>
          <p className="text-xs font-medium text-slate-800">{log.actor}</p>
          <p className="text-[11px] text-slate-400">{log.tenantName}</p>
        </div>
      )
    },
    {
      key: 'timestamp',
      label: 'Timestamp',
      cellClassName: 'text-xs text-slate-500 tabular-nums',
      render: (log) => new Date(log.timestamp).toLocaleString()
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Activity Logs</h1>
        <p className="mt-1 text-sm text-slate-500">
          Audit trail of administrative actions, employee updates, and security events.
        </p>
      </div>

      {loading ? (
        <LoadingState rows={5} />
      ) : (
        <DataTable
          columns={columns}
          data={logs}
          searchQuery={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search events, actors, or resources..."
          page={page}
          pageSize={6}
          onPageChange={setPage}
          emptyTitle="No activity logs found"
          emptyDescription="No audit events match your current filter."
          filterSlot={
            <select
              value={severityFilter}
              onChange={(e) => {
                setSeverityFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="ALL">All Severities</option>
              <option value="INFO">Info</option>
              <option value="WARNING">Warning</option>
              <option value="ERROR">Security / Error</option>
            </select>
          }
        />
      )}
    </div>
  );
}
