import React, { useEffect, useState } from 'react';
import {
  Activity,
  Search,
  Filter,
  RefreshCw,
  Clock,
  User as UserIcon,
  Shield,
  AlertTriangle
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import { ActivityLog } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export const AdminLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getActivityLogs({
        page,
        page_size: 20,
        search: search.trim() || undefined,
        action: actionFilter !== 'ALL' ? actionFilter : undefined,
      });
      setLogs(res.items);
      setTotalPages(res.total_pages);
      setTotalLogs(res.total);
    } catch {
      toast.error('Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const getActionBadgeVariant = (action: string) => {
    if (action.includes('BLOCK') || action.includes('DELETE')) return 'danger';
    if (action.includes('REGISTER') || action.includes('LOGIN')) return 'purple';
    if (action.includes('TOOL')) return 'warning';
    return 'default';
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-emerald-400" />
            Activity & Security Audit Trail
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Chronological log of user registrations, logins, generation requests, and administrative actions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="purple" size="sm" className="font-mono">
            {totalLogs} Events Logged
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchLogs}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <Card padding="md">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search in log description or action..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl glass-card text-xs text-white placeholder-slate-500 border border-white/10 focus:ring-2 focus:ring-emerald-500/40 outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-emerald-500/40 outline-none bg-slate-900 cursor-pointer"
            >
              <option value="ALL">All Actions</option>
              <option value="USER_REGISTER">User Registration</option>
              <option value="USER_LOGIN">User Login</option>
              <option value="CONTENT_GENERATE">Content Generation</option>
              <option value="USER_BLOCK">User Block</option>
              <option value="USER_UNBLOCK">User Unblock</option>
              <option value="USER_DELETE">User Delete</option>
              <option value="CONTENT_DELETE">Content Delete</option>
              <option value="TOOL_STATUS_UPDATE">Tool Toggle</option>
              <option value="SETTINGS_UPDATE">Settings Update</option>
            </select>

            <Button type="submit" variant="primary" size="sm">
              Filter
            </Button>
          </div>
        </form>
      </Card>

      {/* Logs Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-white/5 border-b border-white/10 text-[10px] uppercase font-bold text-slate-400">
              <tr>
                <th className="py-3.5 px-4">Action</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-3">Actor / User</th>
                <th className="py-3.5 px-3">IP Address</th>
                <th className="py-3.5 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Spinner size="md" />
                    <p className="text-xs text-slate-400 mt-2">Loading audit logs...</p>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    No activity logs recorded matching criteria.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge
                        variant={getActionBadgeVariant(log.action) as any}
                        size="sm"
                        className="font-mono text-[9px] uppercase"
                      >
                        {log.action}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 max-w-md">
                      <p className="text-white font-medium">{log.description}</p>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {log.user_email ? (
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-300">
                          <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                          <span>{log.user_email}</span>
                        </div>
                      ) : (
                        <span className="text-slate-500 font-mono text-[10px]">System</span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {log.ip_address || '127.0.0.1'}
                    </td>

                    <td className="py-3.5 px-4 text-right text-slate-400 text-[11px] whitespace-nowrap font-mono">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>
              Page {page} of {totalPages} ({totalLogs} events)
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                Previous
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
