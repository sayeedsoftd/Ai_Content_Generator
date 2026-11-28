import React, { useEffect, useState, useTransition } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  History,
  Search,
  Trash2,
  Heart,
  Copy,
  Check,
  Filter,
  Sparkles,
  Download,
  Edit3,
  Calendar,
  Eye,
  X,
  Save,
  Globe,
  FileText,
  GitCompare,
  FileType,
  ChevronDown
} from 'lucide-react';
import { contentApi } from '../api/content';
import { GeneratedContent } from '../types';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Badge } from '../components/common/Badge';
import { Spinner } from '../components/common/Spinner';
import { SEOAnalyzerModal } from '../components/content/SEOAnalyzerModal';
import { ContentDiffModal } from '../components/content/ContentDiffModal';
import { downloadAsTxt, downloadAsPdf, downloadAsMarkdown } from '../utils/exportUtils';
import toast from 'react-hot-toast';

export const HistoryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filterParam = searchParams.get('filter');

  const [items, setItems] = useState<GeneratedContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTool, setSelectedTool] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [favoriteOnly, setFavoriteOnly] = useState(() => filterParam === 'favorites');

  // Active / Selected item
  const [selectedItem, setSelectedItem] = useState<GeneratedContent | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Edit Modal State
  const [editingItem, setEditingItem] = useState<GeneratedContent | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // View Modal for Mobile / Small Screens
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  // SEO & Diff Modal State
  const [isSeoModalOpen, setIsSeoModalOpen] = useState(false);
  const [isDiffModalOpen, setIsDiffModalOpen] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  useEffect(() => {
    if (filterParam === 'favorites') {
      setFavoriteOnly(true);
    }
  }, [filterParam]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await contentApi.getHistory({
        page,
        page_size: 10,
        search: searchQuery.trim() || undefined,
        tool_type: selectedTool || undefined,
        date_filter: dateFilter !== 'all' ? dateFilter : undefined,
        favorite_only: favoriteOnly || undefined,
      });
      setItems(res.items);
      setTotalPages(res.total_pages);
      setTotalItems(res.total);
      if (res.items.length > 0 && !selectedItem) {
        setSelectedItem(res.items[0]);
      } else if (res.items.length === 0) {
        setSelectedItem(null);
      }
    } catch (e) {
      toast.error('Failed to load content history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [page, selectedTool, dateFilter, favoriteOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchHistory();
  };

  // Content Actions
  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this generated content? This action cannot be undone.')) return;
    try {
      await contentApi.delete(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selectedItem?.id === id) {
        setSelectedItem(null);
      }
      setTotalItems((prev) => Math.max(0, prev - 1));
      toast.success('Content permanently deleted');
    } catch (e) {
      toast.error('Failed to delete content');
    }
  };

  const handleToggleFavorite = async (item: GeneratedContent) => {
    const nextState = !item.is_favorite;
    // Optimistic UI update
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_favorite: nextState } : i))
    );
    if (selectedItem?.id === item.id) {
      setSelectedItem({ ...selectedItem, is_favorite: nextState });
    }

    try {
      if (nextState) {
        await contentApi.favorite(item.id);
        toast.success('Starred to Favorites');
      } else {
        await contentApi.unfavorite(item.id);
        toast.success('Removed from Favorites');
        if (favoriteOnly) {
          setItems((prev) => prev.filter((i) => i.id !== item.id));
        }
      }
    } catch (e) {
      // Revert optimistic update on failure
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, is_favorite: !nextState } : i))
      );
      toast.error('Could not update favorite status');
    }
  };

  const handleCopy = (text: string, id: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownload = async (item: GeneratedContent, format: 'md' | 'txt' = 'md') => {
    try {
      toast.loading(`Preparing ${format.toUpperCase()} export...`, { id: 'download' });
      const safeTitle = item.title.replace(/[^a-zA-Z0-9_\- ]+/g, '').trim().replace(/\s+/g, '_') || `content_${item.id}`;
      await contentApi.download(item.id, format, safeTitle);
      toast.success(`Downloaded ${safeTitle}.${format}`, { id: 'download' });
    } catch (e) {
      toast.error('Download failed', { id: 'download' });
    }
  };

  const handleOpenEdit = (item: GeneratedContent) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditBody(item.generated_content || item.generated_text);
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (!editTitle.trim()) {
      toast.error('Title cannot be empty');
      return;
    }

    setIsSavingEdit(true);
    try {
      const updated = await contentApi.update(editingItem.id, {
        title: editTitle.trim(),
        generated_content: editBody,
        generated_text: editBody,
      });

      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      if (selectedItem?.id === updated.id) {
        setSelectedItem(updated);
      }
      setEditingItem(null);
      toast.success('Content updated successfully in MySQL');
    } catch (e) {
      toast.error('Failed to save changes');
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/50 dark:border-white/10">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-indigo-500" />
            {favoriteOnly ? 'Favorite Content' : 'Content History'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {favoriteOnly
              ? 'Quick access to all your starred generations'
              : `Showing ${totalItems} generated item${totalItems === 1 ? '' : 's'} strictly isolated to your account`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setFavoriteOnly(!favoriteOnly);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              favoriteOnly
                ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/40 shadow-sm'
                : 'glass-button-secondary text-slate-600 dark:text-slate-300'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favoriteOnly ? 'fill-rose-500 text-rose-500' : ''}`} />
            {favoriteOnly ? 'Favorites Only' : 'Filter Favorites'}
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <Card padding="md" className="space-y-3">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Keyword Search */}
          <div className="sm:col-span-5">
            <Input
              placeholder="Search by title or text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
            />
          </div>

          {/* AI Tool Filter */}
          <div className="sm:col-span-4">
            <select
              value={selectedTool}
              onChange={(e) => {
                setSelectedTool(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl px-3.5 py-2.5 text-xs font-medium glass-input"
            >
              <option value="">All 18 AI Tools</option>
              <optgroup label="Core Creation Tools">
                <option value="blog-generator">Blog Generator</option>
                <option value="email-generator">Email Generator</option>
                <option value="caption-generator">Caption Generator</option>
                <option value="content-rewrite">Content Rewrite</option>
                <option value="summarizer">AI Summarizer</option>
              </optgroup>
              <optgroup label="SEO & Optimization">
                <option value="keyword-generator">Keyword Generator</option>
                <option value="seo-optimizer">SEO Optimizer</option>
                <option value="grammar-checker">Grammar & Spell Checker</option>
                <option value="tone-changer">Tone Changer</option>
                <option value="title-generator">Title & Headline Generator</option>
                <option value="similarity-checker">Similarity Checker</option>
              </optgroup>
              <optgroup label="Marketing & Strategy">
                <option value="hashtag-generator">Hashtag Generator</option>
                <option value="product-description">Product Description</option>
                <option value="video-script">YouTube & Reels Script</option>
                <option value="translate-improve">Bangla ↔ English Translate</option>
                <option value="content-ideas">Content Ideas</option>
                <option value="faq-generator">FAQ Generator</option>
                <option value="cta-generator">Call-to-Action Generator</option>
              </optgroup>
            </select>
          </div>

          {/* Date Range Filter */}
          <div className="sm:col-span-3">
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl px-3.5 py-2.5 text-xs font-medium glass-input"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="last_7_days">Last 7 Days</option>
              <option value="last_30_days">Last 30 Days</option>
              <option value="this_month">This Month</option>
            </select>
          </div>
        </form>
      </Card>

      {/* Main Content Area */}
      {loading ? (
        <div className="py-24 flex justify-center">
          <Spinner size="lg" label="Querying MySQL database..." />
        </div>
      ) : items.length === 0 ? (
        <Card padding="lg" className="text-center py-16">
          <Sparkles className="w-12 h-12 text-indigo-400 mx-auto mb-3 opacity-60 animate-pulse" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {favoriteOnly ? 'No favorite content found' : 'No records matching your search'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {favoriteOnly
              ? 'Star content from your history or generator view to quickly retrieve it here.'
              : 'Try clearing your filters or creating fresh content with any of the 18 AI tools.'}
          </p>
          {(searchQuery || selectedTool || dateFilter !== 'all') && (
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearchQuery('');
                setSelectedTool('');
                setDateFilter('all');
                setPage(1);
              }}
            >
              Reset Filters
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Content List Column */}
          <div className="lg:col-span-5 space-y-3">
            {items.map((item) => {
              const active = selectedItem?.id === item.id;
              const displayText = item.generated_content || item.generated_text;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedItem(item);
                    if (window.innerWidth < 1024) {
                      setIsViewModalOpen(true);
                    }
                  }}
                  className={`p-4 rounded-2xl cursor-pointer transition-all border ${
                    active
                      ? 'glass-panel !border-indigo-500 bg-indigo-500/10 shadow-lg ring-1 ring-indigo-500/40'
                      : 'glass-card border-slate-200/60 dark:border-white/5 hover:border-indigo-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="indigo" size="sm">
                        {item.tool_type || item.content_type}
                      </Badge>
                      {item.language && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-semibold">
                          {item.language}
                        </span>
                      )}
                    </div>

                    {/* Quick action icons */}
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleFavorite(item)}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          item.is_favorite
                            ? 'text-rose-500 hover:bg-rose-500/10'
                            : 'text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                        title={item.is_favorite ? 'Unfavorite' : 'Favorite'}
                      >
                        <Heart className={`w-3.5 h-3.5 ${item.is_favorite ? 'fill-rose-500' : ''}`} />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        title="Edit Content"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Delete Content"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate mb-1">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-3">
                    {displayText}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 dark:border-white/5 pt-2">
                    <span className="font-semibold">{item.word_count || 0} words</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(item.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 px-1">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="text-xs font-semibold text-slate-500">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>

          {/* Reader / Inspector Column (Desktop) */}
          <div className="hidden lg:block lg:col-span-7 sticky top-20">
            {selectedItem ? (
              <div className="glass-panel rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 flex flex-col shadow-xl">
                {/* Reader Header */}
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200/50 dark:border-white/10 mb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="indigo" size="sm">
                        {selectedItem.tool_type || selectedItem.content_type}
                      </Badge>
                      <Badge variant="emerald" size="sm">
                        {selectedItem.word_count} words
                      </Badge>
                      {selectedItem.language && (
                        <Badge variant="purple" size="sm">
                          {selectedItem.language}
                        </Badge>
                      )}
                    </div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white pt-1">
                      {selectedItem.title}
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Saved in MySQL • Created {new Date(selectedItem.created_at).toLocaleString()}
                    </p>
                  </div>

                  {/* Actions Toolbar */}
                  <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                    {/* Compare Button */}
                    {(selectedItem.input_data || selectedItem.prompt) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setIsDiffModalOpen(true)}
                        leftIcon={<GitCompare className="w-3.5 h-3.5 text-indigo-500" />}
                        title="Compare Original vs Rewritten Content"
                      >
                        Compare
                      </Button>
                    )}

                    {/* SEO Analyzer Button */}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setIsSeoModalOpen(true)}
                      leftIcon={<Search className="w-3.5 h-3.5 text-indigo-500" />}
                      title="Analyze SEO, Keyword Density, and Readability"
                    >
                      SEO Analyzer
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleToggleFavorite(selectedItem)}
                      title={selectedItem.is_favorite ? 'Unfavorite' : 'Favorite'}
                      leftIcon={
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            selectedItem.is_favorite ? 'text-rose-500 fill-rose-500' : ''
                          }`}
                        />
                      }
                    >
                      {selectedItem.is_favorite ? 'Favorited' : 'Favorite'}
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleOpenEdit(selectedItem)}
                      leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                    >
                      Edit
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        handleCopy(
                          selectedItem.generated_content || selectedItem.generated_text,
                          selectedItem.id
                        )
                      }
                      leftIcon={
                        copiedId === selectedItem.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )
                      }
                    >
                      {copiedId === selectedItem.id ? 'Copied' : 'Copy'}
                    </Button>

                    {/* Download Dropdown */}
                    <div className="relative">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                        leftIcon={<Download className="w-3.5 h-3.5" />}
                        rightIcon={<ChevronDown className="w-3 h-3 text-slate-400" />}
                      >
                        Download
                      </Button>

                      {showDownloadMenu && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setShowDownloadMenu(false)}
                          />
                          <div className="absolute right-0 mt-1.5 w-48 rounded-2xl glass-panel border border-slate-200/80 dark:border-white/15 p-1.5 shadow-2xl z-50 animate-fade-in space-y-0.5">
                            <button
                              onClick={() => {
                                setShowDownloadMenu(false);
                                downloadAsPdf(
                                  selectedItem.title,
                                  selectedItem.generated_content || selectedItem.generated_text,
                                  {
                                    toolType: selectedItem.tool_type || selectedItem.content_type,
                                    wordCount: selectedItem.word_count,
                                  }
                                );
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300 rounded-xl transition-all cursor-pointer text-left"
                            >
                              <FileType className="w-4 h-4 text-rose-500" />
                              <span>Download as PDF (.pdf)</span>
                            </button>

                            <button
                              onClick={() => {
                                setShowDownloadMenu(false);
                                downloadAsTxt(
                                  selectedItem.title,
                                  selectedItem.generated_content || selectedItem.generated_text
                                );
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300 rounded-xl transition-all cursor-pointer text-left"
                            >
                              <FileText className="w-4 h-4 text-amber-500" />
                              <span>Download as TXT (.txt)</span>
                            </button>

                            <button
                              onClick={() => {
                                setShowDownloadMenu(false);
                                downloadAsMarkdown(
                                  selectedItem.title,
                                  selectedItem.generated_content || selectedItem.generated_text
                                );
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300 rounded-xl transition-all cursor-pointer text-left"
                            >
                              <Download className="w-4 h-4 text-indigo-500" />
                              <span>Download as Markdown (.md)</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Content Body */}
                <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[580px] overflow-y-auto pr-2 custom-scrollbar font-normal">
                  {selectedItem.generated_content || selectedItem.generated_text}
                </div>
              </div>
            ) : (
              <div className="glass-panel rounded-2xl border border-slate-200/50 dark:border-white/10 p-16 text-center text-slate-400">
                <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                Select any generated item from the list to preview, edit, copy, or download.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Content Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-2xl rounded-2xl border border-slate-200/50 dark:border-white/15 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/50 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-indigo-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Generated Content
                </h3>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Content Title
                </label>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Enter title..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Content Body (Markdown Supported)
                </label>
                <textarea
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  rows={14}
                  className="w-full rounded-xl p-3 text-xs leading-relaxed font-mono glass-input custom-scrollbar"
                  placeholder="Enter content..."
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200/50 dark:border-white/10">
              <Button variant="secondary" size="sm" onClick={() => setEditingItem(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveEdit}
                isLoading={isSavingEdit}
                leftIcon={<Save className="w-4 h-4" />}
              >
                Save Changes to MySQL
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Detail Modal */}
      {isViewModalOpen && selectedItem && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg max-h-[85vh] rounded-2xl border border-slate-200/50 dark:border-white/15 p-5 shadow-2xl flex flex-col">
            <div className="flex items-start justify-between pb-3 border-b border-slate-200/50 dark:border-white/10 mb-3">
              <div>
                <Badge variant="indigo" size="sm">
                  {selectedItem.tool_type || selectedItem.content_type}
                </Badge>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                  {selectedItem.title}
                </h3>
              </div>
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed pr-2">
              {selectedItem.generated_content || selectedItem.generated_text}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200/50 dark:border-white/10 mt-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleToggleFavorite(selectedItem)}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${selectedItem.is_favorite ? 'text-rose-500 fill-rose-500' : ''}`}
                />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  handleCopy(
                    selectedItem.generated_content || selectedItem.generated_text,
                    selectedItem.id
                  )
                }
              >
                Copy
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleDownload(selectedItem, 'md')}
              >
                Download
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsViewModalOpen(false);
                  handleOpenEdit(selectedItem);
                }}
              >
                Edit
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* SEO Analyzer & Content Comparison Modals */}
      {selectedItem && (
        <>
          <SEOAnalyzerModal
            isOpen={isSeoModalOpen}
            onClose={() => setIsSeoModalOpen(false)}
            title={selectedItem.title}
            content={selectedItem.generated_content || selectedItem.generated_text}
          />

          <ContentDiffModal
            isOpen={isDiffModalOpen}
            onClose={() => setIsDiffModalOpen(false)}
            originalText={selectedItem.input_data || selectedItem.prompt || ''}
            rewrittenText={selectedItem.generated_content || selectedItem.generated_text}
            title={selectedItem.title}
          />
        </>
      )}
    </div>
  );
};
