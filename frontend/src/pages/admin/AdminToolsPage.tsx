import React, { useEffect, useState } from 'react';
import {
  Wand2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  BarChart2,
  Power,
  Layers,
  Search,
  BookOpen,
  Mail,
  MessageSquare,
  FileText,
  Languages,
  Zap,
  ShoppingBag,
  Video,
  Hash,
  GitCompare,
  Lightbulb,
  HelpCircle
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import { AdminToolItem } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

// Icon mapping helper
const getToolIcon = (slug: string) => {
  switch (slug) {
    case 'blog-generator': return BookOpen;
    case 'email-generator': return Mail;
    case 'caption-generator': return MessageSquare;
    case 'content-rewrite': return RefreshCw;
    case 'summarizer': return FileText;
    case 'keyword-generator': return Search;
    case 'seo-optimizer': return Layers;
    case 'grammar-checker': return CheckCircle2;
    case 'tone-changer': return Wand2;
    case 'title-generator': return Zap;
    case 'hashtag-generator': return Hash;
    case 'product-description': return ShoppingBag;
    case 'video-script': return Video;
    case 'translate-improve': return Languages;
    case 'content-ideas': return Lightbulb;
    case 'faq-generator': return HelpCircle;
    case 'cta-generator': return Zap;
    case 'similarity-checker': return GitCompare;
    default: return Wand2;
  }
};

export const AdminToolsPage: React.FC = () => {
  const [tools, setTools] = useState<AdminToolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [updatingSlug, setUpdatingSlug] = useState<string | null>(null);

  const fetchTools = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getTools();
      setTools(data);
    } catch {
      toast.error('Failed to load AI tools catalogue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTools();
  }, []);

  const handleToggleTool = async (tool: AdminToolItem) => {
    setUpdatingSlug(tool.slug);
    const newStatus = !tool.is_active;

    // Optimistic UI update
    setTools((prev) =>
      prev.map((t) => (t.id === tool.id ? { ...t, is_active: newStatus } : t))
    );

    try {
      await adminApi.updateToolStatus(tool.slug, { is_active: newStatus });
      toast.success(
        newStatus
          ? `${tool.name} is now enabled for all users.`
          : `${tool.name} has been disabled.`
      );
    } catch (e: any) {
      // Revert on failure
      setTools((prev) =>
        prev.map((t) => (t.id === tool.id ? { ...t, is_active: tool.is_active } : t))
      );
      toast.error(e.response?.data?.detail || 'Failed to update tool status');
    } finally {
      setUpdatingSlug(null);
    }
  };

  // Compute categories
  const categories = ['all', ...Array.from(new Set(tools.map((t) => t.category)))];

  // Filtered tools
  const filteredTools = tools.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.slug.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalGenerations = tools.reduce((acc, t) => acc + t.usage_count, 0);
  const activeCount = tools.filter((t) => t.is_active).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Wand2 className="w-6 h-6 text-rose-400" />
            AI Tools Management & Controls
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitor API usage, track generation volumes, and dynamically enable or disable any of the 18 AI tools.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="purple" size="sm" className="font-mono">
            {activeCount}/{tools.length} Tools Active
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchTools}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <Card padding="md">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search AI tools by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl glass-card text-xs text-white placeholder-slate-500 border border-white/10 focus:ring-2 focus:ring-rose-500/40 outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                    : 'glass-card text-slate-400 hover:text-white border border-white/10'
                }`}
              >
                {cat === 'all' ? 'All Categories' : cat}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Tools Grid */}
      {loading ? (
        <div className="min-h-[40vh] flex flex-col items-center justify-center space-y-3">
          <Spinner size="lg" />
          <p className="text-xs text-slate-400">Loading AI tools registry...</p>
        </div>
      ) : filteredTools.length === 0 ? (
        <Card padding="lg" className="text-center py-12 text-slate-500 text-xs">
          No AI tools matching '{search}' found.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map((tool) => {
            const Icon = getToolIcon(tool.slug);
            const isUpdating = updatingSlug === tool.slug;
            const usageShare =
              totalGenerations > 0 ? Math.round((tool.usage_count / totalGenerations) * 100) : 0;

            return (
              <Card
                key={tool.slug}
                padding="md"
                className={`flex flex-col justify-between transition-all duration-300 border ${
                  tool.is_active
                    ? 'border-white/10 hover:border-rose-500/30'
                    : 'border-rose-500/30 bg-rose-500/5 opacity-70'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Bar with Icon & Toggle */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-md ${
                          tool.is_active
                            ? 'bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xs text-white leading-tight">{tool.name}</h3>
                        <span className="text-[10px] font-mono text-slate-400 block">{tool.category}</span>
                      </div>
                    </div>

                    {/* Toggle Switch */}
                    <button
                      type="button"
                      onClick={() => handleToggleTool(tool)}
                      disabled={isUpdating}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        tool.is_active ? 'bg-emerald-500' : 'bg-slate-700'
                      }`}
                      title={tool.is_active ? 'Click to disable tool' : 'Click to enable tool'}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                          tool.is_active ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                    {tool.description}
                  </p>
                </div>

                {/* Footer Metrics */}
                <div className="pt-3 mt-3 border-t border-white/5 flex items-center justify-between text-[11px]">
                  <div className="space-y-0.5">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Usage</span>
                    <p className="font-mono font-bold text-white">
                      {tool.usage_count} gens ({usageShare}%)
                    </p>
                  </div>

                  <div className="text-right space-y-0.5">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Words Generated</span>
                    <p className="font-mono text-slate-300">
                      {tool.total_words ? tool.total_words.toLocaleString() : 0}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
