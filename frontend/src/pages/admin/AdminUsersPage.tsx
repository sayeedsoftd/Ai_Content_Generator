import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Shield,
  Trash2,
  Lock,
  Unlock,
  Eye,
  RefreshCw,
  Coins,
  FileText,
  Calendar,
  AlertTriangle,
  X
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import { billingApi } from '../../api/billing';
import { AdminUserListItem, AdminUserDetail } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';

export const AdminUsersPage: React.FC = () => {
  const { user: currentAdmin } = useAuth();

  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  // Modals
  const [selectedUserDetail, setSelectedUserDetail] = useState<AdminUserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [userToDelete, setUserToDelete] = useState<AdminUserListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Credit & Subscription adjustments
  const [bonusAmount, setBonusAmount] = useState<number>(50);
  const [bonusType, setBonusType] = useState<string>('bonus');
  const [bonusReason, setBonusReason] = useState<string>('Special customer bonus');
  const [extendDays, setExtendDays] = useState<number>(30);
  const [extendReason, setExtendReason] = useState<string>('Promotional extension');
  const [isAdjusting, setIsAdjusting] = useState<boolean>(false);

  const handleGrantBonusCredits = async () => {
    if (!selectedUserDetail) return;
    setIsAdjusting(true);
    try {
      const res = await billingApi.adminAdjustCredits(
        selectedUserDetail.user.id,
        bonusAmount,
        bonusType,
        bonusReason
      );
      toast.success(res.message || 'Credits successfully adjusted!');
      setSelectedUserDetail({
        ...selectedUserDetail,
        user: { ...selectedUserDetail.user, credits: res.credit_balance },
      });
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to adjust credits');
    } finally {
      setIsAdjusting(false);
    }
  };

  const handleExtendSubscription = async () => {
    if (!selectedUserDetail) return;
    setIsAdjusting(true);
    try {
      const res = await billingApi.adminAdjustSubscription(selectedUserDetail.user.id, {
        extend_days: extendDays,
        reason: extendReason,
      });
      toast.success(res.message || 'Subscription extended!');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to extend subscription');
    } finally {
      setIsAdjusting(false);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({
        page,
        page_size: 10,
        search: search.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        role: roleFilter !== 'all' ? roleFilter : undefined,
      });
      setUsers(res.items);
      setTotalPages(res.total_pages);
      setTotalUsers(res.total);
    } catch {
      toast.error('Failed to load user list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, statusFilter, roleFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  // View details
  const handleViewDetail = async (u: AdminUserListItem) => {
    setDetailLoading(true);
    try {
      const detail = await adminApi.getUserDetail(u.id);
      setSelectedUserDetail(detail);
    } catch {
      toast.error('Failed to load user details');
    } finally {
      setDetailLoading(false);
    }
  };

  // Block / Unblock
  const handleToggleBlock = async (u: AdminUserListItem) => {
    if (u.id === currentAdmin?.id) {
      toast.error('You cannot modify your own administrative status.');
      return;
    }

    try {
      if (u.is_active) {
        await adminApi.blockUser(u.id);
        toast.success(`User ${u.email} has been blocked.`);
      } else {
        await adminApi.unblockUser(u.id);
        toast.success(`User ${u.email} has been unblocked.`);
      }
      fetchUsers();
      if (selectedUserDetail && selectedUserDetail.user.id === u.id) {
        setSelectedUserDetail(null);
      }
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Operation failed');
    }
  };

  // Delete user
  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteUser(userToDelete.id);
      toast.success(`User ${userToDelete.email} and all data were deleted.`);
      setUserToDelete(null);
      fetchUsers();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to delete user');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-400" />
            User Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Audit user accounts, monitor usage activity, toggle access permissions, or remove accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="purple" size="sm" className="font-mono">
            {totalUsers} Total Accounts
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchUsers}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <Card padding="md">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by user name or email address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl glass-card text-xs text-white placeholder-slate-500 border border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none bg-slate-900 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="blocked">Blocked Only</option>
            </select>

            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none bg-slate-900 cursor-pointer"
            >
              <option value="all">All Roles</option>
              <option value="user">Regular Users</option>
              <option value="admin">Administrators</option>
            </select>

            <Button type="submit" variant="primary" size="sm">
              Search
            </Button>
          </div>
        </form>
      </Card>

      {/* User Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-white/5 border-b border-white/10 text-[10px] uppercase font-bold text-slate-400">
              <tr>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-3">Role</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-3 text-right">Credits</th>
                <th className="py-3.5 px-3 text-right">Generations</th>
                <th className="py-3.5 px-4">Registered</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Spinner size="md" />
                    <p className="text-xs text-slate-400 mt-2">Loading user accounts...</p>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No users matching the selected filters were found.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentAdmin?.id;
                  return (
                    <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-[10px]">
                            {(u.name ? u.name[0] : u.email[0]).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-white leading-tight">{u.name || 'Unnamed'}</p>
                            <p className="text-[11px] text-slate-400 font-mono">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <Badge
                          variant={u.role === 'admin' ? 'purple' : 'slate'}
                          size="sm"
                          className="capitalize font-semibold text-[10px]"
                        >
                          {u.role}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            u.is_active
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                          {u.is_active ? 'Active' : 'Blocked'}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-200">
                        {u.credits}
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono text-slate-300">
                        {u.total_content_count}
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View details */}
                          <button
                            type="button"
                            onClick={() => handleViewDetail(u)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                            title="View user details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Block / Unblock */}
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleToggleBlock(u)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                u.is_active
                                  ? 'text-amber-400 hover:bg-amber-500/10'
                                  : 'text-emerald-400 hover:bg-emerald-500/10'
                              }`}
                              title={u.is_active ? 'Block user access' : 'Unblock user access'}
                            >
                              {u.is_active ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                            </button>
                          )}

                          {/* Delete */}
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => setUserToDelete(u)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              title="Delete user"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>
              Page {page} of {totalPages} ({totalUsers} users)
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

      {/* User Details Modal */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 rounded-2xl glass-panel border border-white/15 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-black">
                  {(selectedUserDetail.user.name ? selectedUserDetail.user.name[0] : selectedUserDetail.user.email[0]).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">{selectedUserDetail.user.name || 'User Profile'}</h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedUserDetail.user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Metrics Snapshot */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl glass-card text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Status</span>
                <span className={`text-xs font-bold ${selectedUserDetail.user.is_active ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {selectedUserDetail.user.is_active ? 'Active' : 'Blocked'}
                </span>
              </div>

              <div className="p-3 rounded-xl glass-card text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Credits</span>
                <span className="text-xs font-bold text-indigo-400">{selectedUserDetail.user.credits}</span>
              </div>

              <div className="p-3 rounded-xl glass-card text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Content</span>
                <span className="text-xs font-bold text-white">{selectedUserDetail.user.total_content_count}</span>
              </div>

              <div className="p-3 rounded-xl glass-card text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Words</span>
                <span className="text-xs font-bold text-white">{selectedUserDetail.user.total_words?.toLocaleString()}</span>
              </div>
            </div>

            {/* Recent Generated Content */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Recent Generated Content ({selectedUserDetail.recent_contents.length})
              </h4>
              <div className="divide-y divide-white/5 border border-white/10 rounded-xl overflow-hidden glass-card">
                {selectedUserDetail.recent_contents.length > 0 ? (
                  selectedUserDetail.recent_contents.map((item) => (
                    <div key={item.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-white">{item.title}</p>
                        <p className="text-[10px] text-slate-400">
                          {item.tool_type} • {item.word_count} words • {item.language}
                        </p>
                      </div>
                      <span className="text-[10px] text-slate-500 whitespace-nowrap">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-xs text-slate-500 text-center">No content generated by this user yet.</p>
                )}
              </div>
            </div>

            {/* Recent User Activity */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Recent Audit Logs</h4>
              <div className="divide-y divide-white/5 border border-white/10 rounded-xl overflow-hidden glass-card">
                {selectedUserDetail.recent_logs.length > 0 ? (
                  selectedUserDetail.recent_logs.map((log) => (
                    <div key={log.id} className="p-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <Badge variant="purple" size="sm" className="font-mono text-[9px]">
                          {log.action}
                        </Badge>
                        <span className="text-slate-300">{log.description}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-xs text-slate-500 text-center">No activity history for this user.</p>
                )}
              </div>
            </div>

            {/* Admin Credit & Subscription Adjustments */}
            <div className="p-4 rounded-2xl glass-card border border-indigo-500/20 bg-indigo-500/5 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-400" /> Administrative Credit & Subscription Overrides
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Adjust Credits Box */}
                <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-2">
                  <span className="font-bold text-white block">Add / Deduct Credits</span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400">Amount (+/-)</label>
                      <input
                        type="number"
                        value={bonusAmount}
                        onChange={(e) => setBonusAmount(Number(e.target.value))}
                        className="w-full px-2.5 py-1 rounded-lg glass-input text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Type</label>
                      <select
                        value={bonusType}
                        onChange={(e) => setBonusType(e.target.value)}
                        className="w-full px-2 py-1 rounded-lg glass-input text-xs"
                      >
                        <option value="bonus">Bonus</option>
                        <option value="promotional">Promotional</option>
                        <option value="free">Free Gift</option>
                        <option value="manual_adjustment">Correction</option>
                      </select>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Reason (e.g. Compensation, reward)..."
                    value={bonusReason}
                    onChange={(e) => setBonusReason(e.target.value)}
                    className="w-full px-2.5 py-1 rounded-lg glass-input text-xs"
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full mt-1"
                    onClick={handleGrantBonusCredits}
                    isLoading={isAdjusting}
                  >
                    Apply Credits
                  </Button>
                </div>

                {/* Extend Subscription Days Box */}
                <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-2">
                  <span className="font-bold text-white block">Extend Subscription</span>
                  <div>
                    <label className="text-[10px] text-slate-400">Days to Extend</label>
                    <input
                      type="number"
                      min="1"
                      value={extendDays}
                      onChange={(e) => setExtendDays(Number(e.target.value))}
                      className="w-full px-2.5 py-1 rounded-lg glass-input text-xs font-mono font-bold"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Reason (e.g. Free trial extension)..."
                    value={extendReason}
                    onChange={(e) => setExtendReason(e.target.value)}
                    className="w-full px-2.5 py-1 rounded-lg glass-input text-xs"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full mt-1"
                    onClick={handleExtendSubscription}
                    isLoading={isAdjusting}
                  >
                    Grant Extension Days
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedUserDetail(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md p-6 rounded-2xl glass-panel border border-rose-500/30 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-black text-white">Permanently Delete User?</h3>
              <p className="text-xs text-slate-400">
                Are you sure you want to delete user <strong className="text-white">{userToDelete.email}</strong>?
                This will delete all their generated content, favorites, and history. This cannot be undone.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button
                variant="ghost"
                size="md"
                onClick={() => setUserToDelete(null)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleConfirmDelete}
                isLoading={isDeleting}
                className="flex-1"
              >
                Delete Account
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
