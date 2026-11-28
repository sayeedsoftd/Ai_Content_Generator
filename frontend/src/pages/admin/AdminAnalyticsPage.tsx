import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Globe,
  Users,
  FileText,
  RefreshCw,
  Sparkles,
  PieChart,
  Award
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import { AdminAnalytics } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export const AdminAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAnalytics();
      setData(res);
    } catch {
      toast.error('Failed to load platform analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Spinner size="lg" />
        <p className="text-xs text-slate-400">Aggregating platform growth & AI generation metrics...</p>
      </div>
    );
  }

  const maxContentVal = Math.max(
    ...(data?.content_trends.map((x) => x.generations) || [1]),
    5
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-400" />
            Platform Analytics & Intelligence
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Historical trends, 14-day production volume, bilingual distribution, and power user ranking.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={fetchAnalytics}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Refresh Data
        </Button>
      </div>

      {/* 14-Day Generation Volume Timeline */}
      <Card padding="lg">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              14-Day Content Generation Curve
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Daily volume of generated articles, copy, and scripts</p>
          </div>
          <Badge variant="purple" size="sm">
            14 Days Window
          </Badge>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5 sm:gap-2.5 pt-4 pb-2 items-end h-52">
          {data?.content_trends.map((item) => {
            const heightPct = Math.max(10, Math.round((item.generations / maxContentVal) * 100));

            return (
              <div key={item.date} className="flex flex-col items-center gap-2 h-full justify-end group">
                <span className="text-[9px] font-mono font-bold text-indigo-300 opacity-0 group-hover:opacity-100 transition-opacity">
                  {item.generations}
                </span>
                <div className="w-full bg-white/5 rounded-xl p-0.5 flex flex-col justify-end h-36">
                  <div
                    className="w-full bg-gradient-to-t from-indigo-600 via-purple-500 to-rose-400 rounded-lg transition-all duration-500 group-hover:brightness-125"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[9px] font-semibold text-slate-400 whitespace-nowrap rotate-45 sm:rotate-0 mt-1">
                  {item.date}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Two Column Grid: Language Distribution & Power Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Language Breakdown */}
        <Card padding="lg">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-cyan-400" />
              Bilingual Content Breakdown
            </h3>
            <span className="text-[11px] text-slate-400">English vs বাংলা</span>
          </div>

          <div className="space-y-4 pt-2">
            {data?.language_breakdown && data.language_breakdown.length > 0 ? (
              data.language_breakdown.map((item) => (
                <div key={item.language} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          item.language === 'Bangla' ? 'bg-emerald-400' : 'bg-indigo-400'
                        }`}
                      />
                      {item.language === 'Bangla' ? 'Bangla (বাংলা)' : 'English (Global)'}
                    </span>
                    <span className="font-mono text-slate-300">
                      {item.count} copies ({item.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.language === 'Bangla'
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : 'bg-gradient-to-r from-indigo-500 to-purple-500'
                      }`}
                      style={{ width: `${Math.max(6, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No language data recorded yet.</p>
            )}
          </div>
        </Card>

        {/* Top 5 Power Generating Users */}
        <Card padding="lg">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              Top Generating Power Users
            </h3>
            <span className="text-[11px] text-slate-400">By Generation Count</span>
          </div>

          <div className="divide-y divide-white/5">
            {data?.top_generating_users && data.top_generating_users.length > 0 ? (
              data.top_generating_users.map((u, i) => (
                <div key={u.user_id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold text-[10px]">
                      #{i + 1}
                    </span>
                    <div>
                      <p className="font-bold text-white leading-tight">{u.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{u.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-white">{u.count} gens</p>
                    <p className="text-[10px] text-slate-400">{u.words?.toLocaleString()} words</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No power users ranked yet.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Tool Performance Table */}
      <Card padding="lg">
        <h3 className="text-sm font-bold text-white mb-3">AI Tool Performance & Word Production</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-white/5 border-b border-white/10 text-[10px] uppercase font-bold text-slate-400">
              <tr>
                <th className="py-2.5 px-3">AI Tool</th>
                <th className="py-2.5 px-3 text-right">Generations</th>
                <th className="py-2.5 px-3 text-right">Words Generated</th>
                <th className="py-2.5 px-3 text-right">Platform Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {data?.tool_performance.map((tool) => (
                <tr key={tool.slug} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 px-3 font-sans font-semibold text-white">{tool.tool}</td>
                  <td className="py-2.5 px-3 text-right text-slate-200">{tool.count}</td>
                  <td className="py-2.5 px-3 text-right text-slate-300">{tool.words.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-right text-rose-400 font-bold">{tool.share}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
