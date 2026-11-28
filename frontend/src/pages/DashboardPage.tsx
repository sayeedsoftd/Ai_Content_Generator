import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Wand2,
  FileText,
  Heart,
  TrendingUp,
  Coins,
  ArrowRight,
  BookOpen,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Check,
  Copy,
  Clock,
  Layers,
  Zap,
  BarChart3,
  AlertTriangle,
  CreditCard,
  Calendar
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { contentApi } from '../api/content';
import { templateApi } from '../api/templates';
import { billingApi } from '../api/billing';
import { GeneratedContent, ContentTemplate, DashboardStats, UserSubscription } from '../types';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentItems, setRecentItems] = useState<GeneratedContent[]>([]);
  const [templates, setTemplates] = useState<ContentTemplate[]>([]);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, historyRes, templatesRes, subRes] = await Promise.all([
        contentApi.getStats().catch(() => null),
        contentApi.getHistory({ page: 1, page_size: 4 }).catch(() => ({ items: [], total: 0, page: 1, page_size: 4, total_pages: 1 })),
        templateApi.getTemplates().catch(() => []),
        billingApi.getMySubscription().catch(() => null),
      ]);

      if (statsRes) {
        setStats(statsRes);
      } else {
        const wordsSum = (historyRes.items || []).reduce((sum, item) => sum + (item.word_count || 0), 0);
        setStats({
          total_generated: historyRes.total || 0,
          total_words: wordsSum,
          total_favorites: (historyRes.items || []).filter(i => i.is_favorite).length,
          credits_remaining: user?.credits ?? 50,
          credits_used: historyRes.total || 0,
          type_distribution: [],
          recent_activity: [],
        });
      }

      setRecentItems(historyRes.items);
      setTemplates(templatesRes);
      if (subRes) {
        setSubscription(subRes);
      }
    } catch (e) {
      console.error('Failed to load dashboard metrics:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleCopy = (text: string, id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFavoriteToggle = async (item: GeneratedContent, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await contentApi.update(item.id, { is_favorite: !item.is_favorite });
      setRecentItems(recentItems.map((i) => (i.id === item.id ? updated : i)));
      toast.success(updated.is_favorite ? 'Added to favorites' : 'Removed from favorites');
      // Refresh stats
      const newStats = await contentApi.getStats().catch(() => null);
      if (newStats) setStats(newStats);
    } catch {
      toast.error('Could not update favorite');
    }
  };

  const displayName = user?.name || user?.email?.split('@')[0] || 'Creator';

  // Quick Action shortcut cards
  const quickActions = [
    {
      title: 'Draft Blog Post',
      desc: 'SEO structured article with outlines & headers',
      icon: BookOpen,
      slug: 'blog-generator',
      color: 'from-blue-500 to-indigo-600',
    },
    {
      title: 'Generate Cold Email',
      desc: 'High-converting sales pitches & nurture emails',
      icon: Mail,
      slug: 'email-generator',
      color: 'from-purple-500 to-pink-600',
    },
    {
      title: 'Viral Social Caption',
      desc: 'Engaging captions with emojis & trending hashtags',
      icon: MessageSquare,
      slug: 'caption-generator',
      color: 'from-pink-500 to-rose-600',
    },
    {
      title: 'Rewrite & Elevate',
      desc: 'Transform and polish raw notes or drafts',
      icon: RefreshCw,
      slug: 'content-rewrite',
      color: 'from-emerald-500 to-teal-600',
    },
  ];

  if (loading) {
    return (
      <div className="py-24 flex justify-center">
        <Spinner size="lg" label="Loading OmniGen AI Dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Welcome Section */}
      <div className="relative rounded-3xl p-6 sm:p-8 lg:p-10 overflow-hidden glass-panel border border-indigo-500/20 bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-slate-900/60 shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 dark:text-indigo-300 text-xs font-semibold mb-3 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>OmniGen AI Studio &bull; Gemini 1.5</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight mb-3">
            Welcome back, <span className="gradient-text">{displayName}</span>!
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6 max-w-xl">
            {user?.role === 'admin' ? (
              <>
                Empower your workflow with intelligent generation. You have{' '}
                <strong className="text-emerald-500 dark:text-emerald-400">Unlimited Credits</strong> and{' '}
                <strong className="text-emerald-500 dark:text-emerald-400">Unlimited AI Access</strong> to generate all blogs, emails, and campaigns without restrictions.
              </>
            ) : (
              <>
                Empower your workflow with intelligent generation. You have{' '}
                <strong className="text-indigo-600 dark:text-indigo-300">{stats?.credits_remaining ?? user?.credits ?? 0} generation credits</strong> available to generate blogs, emails, and social campaigns.
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/app/generator?template=blog-generator')}
              leftIcon={<Wand2 className="w-4 h-4" />}
            >
              Start Generating Content
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate('/app/history')}
              leftIcon={<Clock className="w-4 h-4" />}
            >
              Explore History
            </Button>
          </div>
        </div>

        {/* Ambient decorative glow */}
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-gradient-to-br from-indigo-500/20 to-pink-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Subscription & Credit Alerts */}
      {user?.role !== 'admin' && (
        <div className="space-y-3">
          {/* Low Credit Warning */}
          {(stats?.credits_remaining ?? user?.credits ?? 0) <= 5 && (
            <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-amber-500/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-500 flex-shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-amber-600 dark:text-amber-400">
                    Low AI Credits Warning ({(stats?.credits_remaining ?? user?.credits ?? 0)} remaining)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Your balance is running low. Upgrade or choose a subscription plan to continue creating without interruption.
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/app/subscription')}
                leftIcon={<CreditCard className="w-4 h-4" />}
                className="flex-shrink-0 !bg-amber-600 hover:!bg-amber-700 !text-white"
              >
                Top up Credits
              </Button>
            </div>
          )}

          {/* Subscription Expiry Warning (< 5 days) */}
          {subscription?.is_active && subscription?.remaining_days <= 5 && subscription?.remaining_days > 0 && (
            <div className="p-4 rounded-2xl border border-purple-500/30 bg-purple-500/10 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-purple-500/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400 flex-shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-purple-600 dark:text-purple-300">
                    Plan Expiring Soon: {subscription.plan_name || 'Active Plan'} ({subscription.remaining_days} days left)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Renew now and your remaining days will automatically stack onto your new duration.
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/app/subscription')}
                className="flex-shrink-0"
              >
                Renew & Stack Days
              </Button>
            </div>
          )}

          {/* Subscription Expired Alert */}
          {subscription?.status === 'expired' && (
            <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-rose-500/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-500 flex-shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-rose-600 dark:text-rose-400">
                    Subscription Expired: {subscription.plan_name || 'Previous Plan'}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Your subscription duration has ended. Pick a new plan to restore full quotas and unlocked features.
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/app/subscription')}
                className="flex-shrink-0"
              >
                Reactivate Subscription
              </Button>
            </div>
          )}
        </div>
      )}

      {/* 2. Top Stats Overview (4 Metric Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Generated Content */}
        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Generated</p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats?.total_generated ?? 0}
            </h3>
            <span className="text-[11px] text-emerald-500 font-medium flex items-center gap-1 mt-1">
              <TrendingUp className="w-3 h-3" />
              <span>Lifetime creations</span>
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500">
            <FileText className="w-6 h-6" />
          </div>
        </Card>

        {/* Total Words Generated */}
        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Words Generated</p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats?.total_words?.toLocaleString() ?? 0}
            </h3>
            <span className="text-[11px] text-indigo-500 font-medium flex items-center gap-1 mt-1">
              <Zap className="w-3 h-3" />
              <span>Full copy output</span>
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500">
            <Layers className="w-6 h-6" />
          </div>
        </Card>

        {/* Favorite Content Count */}
        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saved Favorites</p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats?.total_favorites ?? 0}
            </h3>
            <span className="text-[11px] text-rose-500 font-medium flex items-center gap-1 mt-1">
              <Heart className="w-3 h-3 fill-rose-500" />
              <span>Starred for quick reuse</span>
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500">
            <Heart className="w-6 h-6" />
          </div>
        </Card>

        {/* Credits Remaining */}
        <Card
          padding="md"
          className="flex items-center justify-between cursor-pointer hover:border-indigo-500/40 transition-all group"
          onClick={() => navigate(user?.role === 'admin' ? '/admin/dashboard' : '/app/subscription')}
        >
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {user?.role === 'admin' ? 'Credits Status' : 'Available Credits'}
              </p>
              {subscription?.is_active && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 font-bold border border-indigo-500/20">
                  {subscription.plan_name || 'Active'}
                </span>
              )}
            </div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {user?.role === 'admin' ? (
                <span className="text-emerald-500 dark:text-emerald-400 flex items-center gap-1">
                  <span>Unlimited</span>
                  <span className="text-xl">∞</span>
                </span>
              ) : (
                stats?.credits_remaining ?? user?.credits ?? 0
              )}
            </h3>
            <span className={`text-[11px] font-medium flex items-center gap-1 mt-1 ${user?.role === 'admin' ? 'text-emerald-500 font-bold' : 'text-amber-500'}`}>
              {user?.role === 'admin' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Unlimited AI Access</span>
                </>
              ) : (
                <>
                  <Coins className="w-3.5 h-3.5" />
                  <span>
                    {subscription?.is_active
                      ? `${subscription.remaining_days} days left`
                      : `Tier: ${user?.tier || 'Free'}`}
                  </span>
                </>
              )}
            </span>
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform ${user?.role === 'admin' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-amber-500/10 border border-amber-500/20 text-amber-500'}`}>
            {user?.role === 'admin' ? <Sparkles className="w-6 h-6" /> : <Coins className="w-6 h-6" />}
          </div>
        </Card>
      </div>

      {/* 3. Quick Action Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Quick Actions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Jump straight into your most frequent creation flows
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Card
                key={action.title}
                interactive
                padding="md"
                onClick={() => navigate(`/app/generator?template=${action.slug}`)}
                className="group relative overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${action.color} text-white flex items-center justify-center mb-3 shadow-md group-hover:scale-105 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                    {action.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {action.desc}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200/50 dark:border-white/5 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <span>Create Now</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* 4. Usage Statistics & Activity Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Credit Meter & Distribution */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Card padding="lg" className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Usage Statistics
                  </h3>
                </div>
                <Badge variant="indigo" size="sm">
                  Active Quota
                </Badge>
              </div>

              {/* Progress visual */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Credits Consumed</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {stats?.credits_used ?? 0} / 50 Used
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-2.5 rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.min(100, Math.max(4, (((stats?.credits_used ?? 0) / 50) * 100)))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Breakdown by Type */}
              <div className="space-y-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Content Breakdown by Tool
                </span>
                {stats?.type_distribution && stats.type_distribution.length > 0 ? (
                  stats.type_distribution.map((dist) => (
                    <div key={dist.type} className="flex items-center justify-between text-xs py-1 border-b border-slate-200/50 dark:border-white/5">
                      <span className="capitalize text-slate-600 dark:text-slate-300">
                        {dist.type.replace('-', ' ')}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400">{dist.words} words</span>
                        <Badge variant="purple" size="sm">
                          {dist.count} created
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic py-2">
                    Create your first post to see content category analytics!
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200/50 dark:border-white/5 flex items-center justify-between text-xs text-slate-500">
              <span>Next credit refresh: Monthly cycle</span>
              <button
                onClick={() => navigate('/#pricing')}
                className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
              >
                Upgrade Plan &rarr;
              </button>
            </div>
          </Card>
        </div>

        {/* Right Column: Weekly Activity Overview */}
        <div className="lg:col-span-7 flex flex-col">
          <Card padding="lg" className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    7-Day Activity Monitor
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Daily generation trend and productivity timeline
                  </p>
                </div>
                <Badge variant="emerald" size="sm">
                  Live Sync
                </Badge>
              </div>

              {/* Activity bars */}
              <div className="grid grid-cols-7 gap-2 pt-6 pb-4 items-end h-40">
                {(stats?.recent_activity && stats.recent_activity.length > 0
                  ? stats.recent_activity
                  : [
                      { date: 'Mon', generations: 1 },
                      { date: 'Tue', generations: 2 },
                      { date: 'Wed', generations: 0 },
                      { date: 'Thu', generations: 4 },
                      { date: 'Fri', generations: 3 },
                      { date: 'Sat', generations: 1 },
                      { date: 'Sun', generations: 2 },
                    ]
                ).map((act, index) => {
                  const heightPct = Math.min(100, Math.max(15, act.generations * 22));
                  return (
                    <div key={index} className="flex flex-col items-center gap-2 h-full justify-end group">
                      <span className="text-[10px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {act.generations}
                      </span>
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600/40 to-indigo-500 transition-all duration-500 group-hover:from-indigo-600 group-hover:to-pink-500"
                        style={{ height: `${heightPct}%` }}
                      />
                      <span className="text-[10px] text-slate-500 font-medium truncate max-w-full">
                        {act.date}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-white/5 flex items-center justify-between text-xs text-slate-400">
              <span>Avg output speed: ~1.2s</span>
              <span className="text-emerald-500 font-medium">System Operating at Peak Performance</span>
            </div>
          </Card>
        </div>
      </div>

      {/* 5. AI Tool Cards (Full Suite Grid) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              AI Generator Tools
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Specialized Gemini prompt engines built for high engagement
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/app/generator')}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Open Studio
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {templates.map((tpl) => (
            <Card
              key={tpl.id}
              interactive
              padding="md"
              onClick={() => navigate(`/app/generator?template=${tpl.slug}`)}
              className="group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <Badge variant="indigo" size="sm">
                    {tpl.category}
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                  {tpl.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {tpl.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/50 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-500">
                <span className="capitalize">Tone: {tpl.default_tone}</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-semibold group-hover:translate-x-1 transition-transform">
                  Launch &rarr;
                </span>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* 6. Recent Content */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Recent Content
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your latest generated drafts and copy
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/app/history')}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            All Content
          </Button>
        </div>

        {recentItems.length === 0 ? (
          <Card padding="lg" className="text-center py-12">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/5 mx-auto flex items-center justify-center text-slate-400 mb-3">
              <Clock className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">No content generated yet</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
              Get started by launching any AI generator tool to produce instant copy.
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/app/generator')}
            >
              Generate First Content
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentItems.map((item) => (
              <Card
                key={item.id}
                interactive
                padding="md"
                onClick={() => navigate('/app/history')}
                className="group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="indigo" size="sm">
                      {item.content_type}
                    </Badge>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => handleFavoriteToggle(item, e)}
                        className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                        title={item.is_favorite ? 'Remove Favorite' : 'Save Favorite'}
                      >
                        <Heart
                          className={`w-4 h-4 ${item.is_favorite ? 'text-rose-500 fill-rose-500' : ''}`}
                        />
                      </button>
                      <button
                        onClick={(e) => handleCopy(item.generated_text, item.id, e)}
                        className="p-1 text-slate-400 hover:text-indigo-500 transition-colors"
                        title="Copy text"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate mb-1">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {item.generated_text}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/50 dark:border-white/5 flex items-center justify-between text-xs text-slate-500">
                  <span>{item.word_count} words &bull; {new Date(item.created_at).toLocaleDateString()}</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold group-hover:translate-x-1 transition-transform">
                    View & Edit &rarr;
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
