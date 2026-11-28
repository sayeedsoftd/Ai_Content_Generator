import React, { useEffect, useState } from 'react';
import {
  FileText,
  Search,
  Filter,
  Trash2,
  Eye,
  RefreshCw,
  Calendar,
  Languages,
  User as UserIcon,
  AlertTriangle,
  X,
  Copy,
  Check
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import { AdminContentListItem } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export const AdminContentPage: React.FC = () => {
  const [items, setItems] = useState<AdminContentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [toolFilter, setToolFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');

  // Preview & Delete Modals
  const [previewItem, setPreviewItem] = useState<AdminContentListItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<AdminContentListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchContent = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getContent({
        page,
        page_size: 10,
        search: search.trim() || undefined,
        tool_type: toolFilter !== 'all' ? toolFilter : undefined,
        date_filter: dateFilter !== 'all' ? dateFilter : undefined,
      });
      setItems(res.items);
      setTotalPages(res.total_pages);
      setTotalItems(res.total);
    } catch {
      toast.error('Failed to load content list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContent();
  }, [page, toolFilter, dateFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchContent();
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied content to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteContent(itemToDelete.id);
      toast.success('Content item deleted successfully.');
      setItemToDelete(null);
      if (previewItem && previewItem.id === itemToDelete.id) {
        setPreviewItem(null);
      }
      fetchContent();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to delete content');
    } finally {
      setIsDeleting(false);
    }
  };

  const toolsList = [
    { slug: 'all', name: 'All Tools' },
    { slug: 'blog-generator', name: 'Blog Generator' },
    { slug: 'email-generator', name: 'Email Generator' },
    { slug: 'caption-generator', name: 'Caption Generator' },
    { slug: 'content-rewrite', name: 'Content Rewrite' },
    { slug: 'summarizer', name: 'AI Summarizer' },
    { slug: 'keyword-generator', name: 'Keyword Generator' },
    { slug: 'seo-optimizer', name: 'SEO Optimizer' },
    { slug: 'grammar-checker', name: 'Grammar Checker' },
    { slug: 'tone-changer', name: 'Tone Changer' },
    { slug: 'title-generator', name: 'Title Generator' },
    { slug: 'hashtag-generator', name: 'Hashtag Generator' },
    { slug: 'product-description', name: 'Product Description' },
    { slug: 'video-script', name: 'Video Script' },
    { slug: 'translate-improve', name: 'Translate & Improve' },
    { slug: 'content-ideas', name: 'Content Ideas' },
    { slug: 'faq-generator', name: 'FAQ Generator' },
    { slug: 'cta-generator', name: 'CTA Generator' },
    { slug: 'similarity-checker', name: 'Similarity Checker' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-purple-400" />
            Content Moderation & Archive
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Audit, inspect, and moderate all AI-generated content across all user accounts in real time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="purple" size="sm" className="font-mono">
            {totalItems} Generated Copies
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchContent}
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
              placeholder="Search content by title, keyword, or body text..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl glass-card text-xs text-white placeholder-slate-500 border border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Tool Filter */}
            <select
              value={toolFilter}
              onChange={(e) => {
                setToolFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none bg-slate-900 cursor-pointer"
            >
              {toolsList.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>

            {/* Date Filter */}
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none bg-slate-900 cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="last_7_days">Last 7 Days</option>
              <option value="last_30_days">Last 30 Days</option>
              <option value="this_month">This Month</option>
            </select>

            <Button type="submit" variant="primary" size="sm">
              Filter
            </Button>
          </div>
        </form>
      </Card>

      {/* Content Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-white/5 border-b border-white/10 text-[10px] uppercase font-bold text-slate-400">
              <tr>
                <th className="py-3.5 px-4">Title & Excerpt</th>
                <th className="py-3.5 px-3">AI Tool</th>
                <th className="py-3.5 px-3">Author</th>
                <th className="py-3.5 px-3 text-right">Words</th>
                <th className="py-3.5 px-3">Language</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Spinner size="md" />
                    <p className="text-xs text-slate-400 mt-2">Loading content records...</p>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No generated content matching the criteria.
                  </td>
                </tr>
              ) : (
                items.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 max-w-xs sm:max-w-md">
                      <p className="font-bold text-white truncate">{c.title}</p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {c.generated_content.replace(/[#*`_]/g, '').slice(0, 80)}...
                      </p>
                    </td>

                    <td className="py-3.5 px-3">
                      <Badge variant="purple" size="sm" className="font-semibold text-[10px] whitespace-nowrap">
                        {c.tool_type.replace('-', ' ')}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <UserIcon className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                        <span className="font-mono text-[11px] text-slate-300 truncate max-w-[130px]" title={c.user_email}>
                          {c.user_email}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-200">
                      {c.word_count}
                    </td>

                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/5 border border-white/10 text-slate-300">
                        {c.language}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(c)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                          title="View complete text"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setItemToDelete(c)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Delete content"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
              Page {page} of {totalPages} ({totalItems} records)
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

      {/* Full Content Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto p-6 rounded-2xl glass-panel border border-white/15 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <span className="text-[10px] uppercase font-bold text-rose-400 font-mono">
                  {previewItem.tool_type} • ID #{previewItem.id}
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">{previewItem.title}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Author: <span className="font-mono text-slate-300">{previewItem.user_email}</span> • Created:{' '}
                  {new Date(previewItem.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Original Input Prompt if stored */}
            {previewItem.input_data && (
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Original User Input / Prompt:</span>
                <p className="font-mono text-[11px] whitespace-pre-wrap leading-relaxed max-h-24 overflow-y-auto">
                  {previewItem.input_data}
                </p>
              </div>
            )}

            {/* Generated Output */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Generated Output ({previewItem.word_count} words • {previewItem.language})
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopyText(previewItem.generated_content)}
                  leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  className="!text-xs"
                >
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>

              <div className="p-4 rounded-xl glass-card border border-white/10 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-sans max-h-96 overflow-y-auto">
                {previewItem.generated_content}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setItemToDelete(previewItem);
                }}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete Content
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setPreviewItem(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md p-6 rounded-2xl glass-panel border border-rose-500/30 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-black text-white">Delete Content Item?</h3>
              <p className="text-xs text-slate-400">
                Are you sure you want to delete <strong className="text-white">'{itemToDelete.title}'</strong> (ID #{itemToDelete.id})? This action cannot be reversed.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button
                variant="ghost"
                size="md"
                onClick={() => setItemToDelete(null)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleDeleteConfirm}
                isLoading={isDeleting}
                className="flex-1"
              >
                Delete Content
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
