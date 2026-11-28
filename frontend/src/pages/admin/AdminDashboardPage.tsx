import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  FileText,
  Sparkles,
  Heart,
  TrendingUp,
  Clock,
  ArrowRight,
  Shield,
  Wand2,
  AlertCircle,
  Activity,
  Layers,
  CheckCircle2,
  BarChart3,
  RefreshCw,
  Zap,
  ChevronRight,
  CreditCard
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import { billingApi } from '../../api/billing';
import { AdminDashboardStats, BillingStats } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [billingStats, setBillingStats] = useState<BillingStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const [dashData, billData] = await Promise.all([
        adminApi.getDashboard(),
        billingApi.adminGetBillingStats().catch(() => null),
      ]);
      setStats(dashData);
      if (billData) setBillingStats(billData);
    } catch (e: any) {
      toast.error('Failed to load admin dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Spinner size="lg" />
        <p className="text-xs text-slate-400">Loading system metrics & statistics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Central Administration
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Platform Overview & System KPIs
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5" /> Unlimited Credits
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              <Zap className="w-3.5 h-3.5" /> Unlimited AI Access
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            Real-time analytics, user growth metrics, and AI request volumes across OmniGen SaaS.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchStats}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh Metrics
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total Users */}
        <Card padding="md" className="border-indigo-500/20 bg-indigo-500/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Users</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white">{stats?.total_users ?? 0}</p>
          <p className="text-[10px] text-slate-400 mt-1">Platform accounts</p>
        </Card>

        {/* Total Active Users */}
        <Card padding="md" className="border-emerald-500/20 bg-emerald-500/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-400">Active Users</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400">{stats?.total_active_users ?? 0}</p>
          <p className="text-[10px] text-slate-400 mt-1">Active status</p>
        </Card>

        {/* Total Generated Content */}
        <Card padding="md" className="border-purple-500/20 bg-purple-500/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Content</span>
            <FileText className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-white">{stats?.total_generated_content ?? 0}</p>
          <p className="text-[10px] text-slate-400 mt-1">Articles & copy</p>
        </Card>

        {/* Total AI Requests */}
        <Card padding="md" className="border-cyan-500/20 bg-cyan-500/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-400">AI Requests</span>
            <Sparkles className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-black text-cyan-400">{stats?.total_ai_requests ?? 0}</p>
          <p className="text-[10px] text-slate-400 mt-1">Gemini API calls</p>
        </Card>

        {/* Total Favorites */}
        <Card padding="md" className="border-rose-500/20 bg-rose-500/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-400">Favorites</span>
            <Heart className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-400">{stats?.total_favorites ?? 0}</p>
          <p className="text-[10px] text-slate-400 mt-1">Saved items</p>
        </Card>

        {/* Generated Today */}
        <Card padding="md" className="border-amber-500/20 bg-amber-500/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-400">Generated Today</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400">{stats?.total_content_generated_today ?? 0}</p>
          <p className="text-[10px] text-slate-400 mt-1">Past 24 hours</p>
        </Card>
      </div>

      {/* Financial & Subscription Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <Card padding="md" className="border-emerald-500/30 bg-gradient-to-br from-emerald-950/30 via-slate-900/40 to-slate-950/40">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-emerald-400">Total Revenue</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">
            ৳{(billingStats?.total_revenue ?? 0).toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">From approved manual payments</p>
        </Card>

        {/* Pending Payments */}
        <Card
          padding="md"
          className="border-amber-500/30 bg-gradient-to-br from-amber-950/30 via-slate-900/40 to-slate-950/40 cursor-pointer hover:border-amber-500/50 transition-all"
          onClick={() => navigate('/admin/payments')}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-amber-400">Pending Payments</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 font-mono">
            {billingStats?.pending_payments_count ?? 0}
          </p>
          <p className="text-[10px] text-amber-300/80 mt-1 flex items-center gap-1">
            <span>Awaiting verification</span> &rarr;
          </p>
        </Card>

        {/* Approved Payments */}
        <Card padding="md" className="border-indigo-500/30 bg-indigo-500/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-indigo-400">Approved Payments</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">
            {billingStats?.approved_payments_count ?? 0}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Subscriptions funded</p>
        </Card>

        {/* Active Subscriptions */}
        <Card padding="md" className="border-purple-500/30 bg-purple-500/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-purple-400">Active Subscriptions</span>
            <CreditCard className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">
            {billingStats?.active_subscriptions_count ?? 0}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Currently paying customers</p>
        </Card>
      </div>

      {/* Analytics & Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Most Used AI Tools Ranking */}
        <Card padding="lg" className="lg:col-span-1">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-rose-400" />
              Top AI Tools by Demand
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">18 Tools</span>
          </div>

          <div className="space-y-3.5">
            {stats?.most_used_tools && stats.most_used_tools.length > 0 ? (
              stats.most_used_tools.map((tool, index) => (
                <div key={tool.tool_type} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-white/5 flex items-center justify-center font-mono font-bold text-[10px] text-slate-400">
                        #{index + 1}
                      </span>
                      <span className="font-semibold text-slate-200">{tool.name}</span>
                    </div>
                    <span className="text-slate-400 font-mono">{tool.count} gens ({tool.percentage}%)</span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-indigo-500 rounded-full"
                      style={{ width: `${Math.min(100, Math.max(8, tool.percentage))}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No tool generation metrics recorded yet.</p>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-white/10 flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/admin/tools')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="!text-xs"
            >
              Manage All 18 Tools
            </Button>
          </div>
        </Card>

        {/* 7-Day Generation & Registration Activity */}
        <Card padding="lg" className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-400" />
                7-Day Content Generation & Activity Curve
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Daily volume of AI articles and copies generated</p>
            </div>
            <Badge variant="purple" size="sm">
              {stats?.total_words_generated?.toLocaleString() ?? 0} Total Words
            </Badge>
          </div>

          {/* Visual Activity Bars */}
          <div className="grid grid-cols-7 gap-2 sm:gap-4 pt-4 pb-2 items-end h-44">
            {stats?.content_generation_activity.map((item) => {
              const maxVal = Math.max(...(stats?.content_generation_activity.map((x) => x.generations) || [1]), 5);
              const heightPct = Math.max(12, Math.round((item.generations / maxVal) * 100));

              return (
                <div key={item.date} className="flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] font-mono font-bold text-indigo-300 opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.generations}
                  </span>
                  <div className="w-full max-w-[36px] bg-white/5 rounded-xl p-0.5 flex flex-col justify-end h-32">
                    <div
                      className="w-full bg-gradient-to-t from-indigo-600 via-purple-500 to-rose-400 rounded-lg transition-all duration-500 group-hover:brightness-125"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap">{item.date}</span>
                </div>
              );
            })}
          </div>

          {/* Registrations summary footer */}
          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>
                New Signups this week:{' '}
                <strong className="text-white">
                  {stats?.registrations_over_time.reduce((acc, curr) => acc + curr.users, 0) ?? 0} users
                </strong>
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/admin/analytics')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="!text-xs"
            >
              Detailed Analytics
            </Button>
          </div>
        </Card>
      </div>

      {/* Recent User Activity & Quick Management Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity Feed */}
        <Card padding="lg" className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Recent System & Security Audit Trail
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/admin/logs')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="!text-xs"
            >
              All Logs
            </Button>
          </div>

          <div className="divide-y divide-white/5 space-y-0.5">
            {stats?.recent_activity && stats.recent_activity.length > 0 ? (
              stats.recent_activity.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                  <div className="flex items-start gap-2.5">
                    <Badge variant="purple" size="sm" className="font-mono text-[9px] mt-0.5 uppercase">
                      {log.action}
                    </Badge>
                    <div>
                      <p className="text-slate-200 font-medium">{log.description}</p>
                      <p className="text-[10px] text-slate-400">{log.user_email}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No recent security events logged.</p>
            )}
          </div>
        </Card>

        {/* Quick Administration Controls */}
        <Card padding="lg" className="space-y-4">
          <h3 className="text-sm font-bold text-white mb-2">Quick Administration</h3>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => navigate('/admin/users')}
              className="w-full p-3 rounded-xl glass-card border border-white/10 hover:border-rose-500/30 flex items-center justify-between group transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">
                    User Management
                  </p>
                  <p className="text-[10px] text-slate-400">Manage, block, or delete users</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/content')}
              className="w-full p-3 rounded-xl glass-card border border-white/10 hover:border-rose-500/30 flex items-center justify-between group transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">
                    Content Moderation
                  </p>
                  <p className="text-[10px] text-slate-400">Audit all user generated copies</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/tools')}
              className="w-full p-3 rounded-xl glass-card border border-white/10 hover:border-rose-500/30 flex items-center justify-between group transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
                  <Wand2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">
                    AI Tool Manager
                  </p>
                  <p className="text-[10px] text-slate-400">Enable/disable any of 18 tools</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/settings')}
              className="w-full p-3 rounded-xl glass-card border border-white/10 hover:border-rose-500/30 flex items-center justify-between group transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">
                    System Settings
                  </p>
                  <p className="text-[10px] text-slate-400">Models, limits, maintenance mode</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};
