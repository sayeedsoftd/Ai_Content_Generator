import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Download,
  Heart,
  FileText,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Edit3,
  Save,
  Bookmark,
  Clock,
  Search,
  GitCompare,
  FileType,
  ChevronDown
} from 'lucide-react';
import { GeneratedContent } from '../../types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { SEOAnalyzerModal } from './SEOAnalyzerModal';
import { ContentDiffModal } from './ContentDiffModal';
import { downloadAsTxt, downloadAsPdf, downloadAsMarkdown } from '../../utils/exportUtils';
import { contentApi } from '../../api/content';
import toast from 'react-hot-toast';

interface ContentEditorProps {
  content: GeneratedContent | null;
  originalInputText?: string;
  onFavoriteToggle?: (id: number, currentStatus: boolean) => void;
  onRegenerate?: () => void;
  onContentSaved?: (updated: GeneratedContent) => void;
  isRegenerating?: boolean;
}

export const ContentEditor: React.FC<ContentEditorProps> = ({
  content,
  originalInputText,
  onFavoriteToggle,
  onRegenerate,
  onContentSaved,
  isRegenerating = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editableText, setEditableText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingToDb, setIsSavingToDb] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  // Modals
  const [isSeoModalOpen, setIsSeoModalOpen] = useState(false);
  const [isDiffModalOpen, setIsDiffModalOpen] = useState(false);

  useEffect(() => {
    if (content) {
      setEditableText(content.generated_content || content.generated_text || '');
      setIsEditing(false);
      setIsSavingToDb(false);
    }
  }, [content?.id, content?.is_saved, content?.generated_text, content?.generated_content]);

  if (!content) {
    return (
      <div className="h-full min-h-[460px] flex flex-col items-center justify-center p-8 text-center rounded-3xl glass-panel border border-dashed border-slate-300 dark:border-white/10">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
          <Sparkles className="w-8 h-8 text-indigo-500 animate-pulse" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1.5">
          Your AI Generated Content Will Appear Here
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
          Configure your inputs on the left, select your language (English or বাংলা), and click "Generate Content" to preview your draft and optionally save it to your library.
        </p>
      </div>
    );
  }

  const isPersisted = Boolean(content.id > 0 && content.is_saved !== false);
  const currentDisplay = isEditing ? editableText : content.generated_content || content.generated_text;
  const liveWordCount = editableText.trim().split(/\s+/).filter(Boolean).length;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentDisplay);
    setCopied(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToDatabase = async () => {
    if (isPersisted || isSavingToDb) return;
    const textToSave = (isEditing ? editableText : currentDisplay || '').trim();
    if (!textToSave) {
      toast.error('Content cannot be empty');
      return;
    }
    setIsSavingToDb(true);
    try {
      const saved = await contentApi.save({
        tool_type: content.tool_type || content.content_type,
        title: content.title || `${content.content_type} output`,
        input_data: content.input_data || content.prompt || originalInputText || '',
        generated_content: textToSave,
        language: content.language || 'English',
        tone: content.tone || 'Professional',
        target_audience: content.target_audience,
        is_favorite: content.is_favorite,
      });
      setIsEditing(false);
      if (onContentSaved) {
        onContentSaved(saved);
      }
      toast.success('Content saved to MySQL successfully!');
    } catch (e: any) {
      if (e?.response?.status === 409) {
        toast.error('This content is already saved in your library.');
      } else {
        toast.error(e?.response?.data?.detail || 'Failed to save content');
      }
    } finally {
      setIsSavingToDb(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editableText.trim()) {
      toast.error('Content cannot be empty');
      return;
    }
    if (!isPersisted) {
      const updatedDraft: GeneratedContent = {
        ...content,
        generated_content: editableText,
        generated_text: editableText,
        word_count: liveWordCount,
      };
      setIsEditing(false);
      if (onContentSaved) {
        onContentSaved(updatedDraft);
      }
      toast.success('Draft updated! Click "Save Content" to save to MySQL.');
      return;
    }
    setIsSaving(true);
    try {
      const updated = await contentApi.update(content.id, {
        generated_content: editableText,
        generated_text: editableText,
      });
      setIsEditing(false);
      if (onContentSaved) {
        onContentSaved(updated);
      }
      toast.success('Content changes saved to MySQL!');
    } catch (e) {
      toast.error('Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-3xl glass-panel border border-slate-200/80 dark:border-white/10 overflow-hidden flex flex-col h-full shadow-xl">
      {/* Header Toolbar */}
      <div className="p-4 border-b border-slate-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 dark:bg-white/[0.02]">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-indigo-500 flex-shrink-0" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[200px] sm:max-w-xs">
            {content.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="indigo" size="sm">
            {content.tool_type || content.content_type}
          </Badge>
          <Badge variant="emerald" size="sm">
            {isEditing ? `${liveWordCount} words` : `${content.word_count} words`}
          </Badge>
          {content.language && (
            <Badge variant="purple" size="sm">
              {content.language}
            </Badge>
          )}

          {/* Persistence Status Indicator */}
          {isPersisted ? (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              <CheckCircle2 className="w-3 h-3" />
              <span>Saved in MySQL</span>
            </span>
          ) : (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
              <Clock className="w-3 h-3" />
              <span>Unsaved Draft</span>
            </span>
          )}

          <div className="h-4 w-px bg-slate-300 dark:bg-white/10 mx-1 hidden sm:block" />

          {/* Compare Original & Rewritten */}
          {originalInputText && originalInputText.trim().length > 0 && (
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

          {/* SEO Analyzer Action */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsSeoModalOpen(true)}
            leftIcon={<Search className="w-3.5 h-3.5 text-indigo-500" />}
            title="Analyze SEO, Keyword Density, and Readability"
          >
            SEO Analyzer
          </Button>

          {/* Edit / Save Toggle */}
          {isEditing ? (
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveEdit}
              isLoading={isSaving}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Save Edits
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsEditing(true)}
              leftIcon={<Edit3 className="w-3.5 h-3.5" />}
              title="Edit generated content"
            >
              Edit
            </Button>
          )}

          {/* Regenerate Button */}
          {onRegenerate && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRegenerate}
              isLoading={isRegenerating}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              title="Regenerate output"
            >
              Regenerate
            </Button>
          )}

          {/* Save Content Button */}
          <Button
            variant={isPersisted ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleSaveToDatabase}
            isLoading={isSavingToDb}
            disabled={isPersisted}
            leftIcon={
              isPersisted ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )
            }
            className={
              isPersisted
                ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 cursor-default'
                : ''
            }
            title={isPersisted ? 'Already saved to MySQL' : 'Save this content to your library'}
          >
            {isPersisted ? 'Saved' : 'Save Content'}
          </Button>

          {/* Copy Button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            leftIcon={
              copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )
            }
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>

          {/* Favorite Toggle */}
          {onFavoriteToggle && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onFavoriteToggle(content.id, content.is_favorite)}
              className={content.is_favorite ? '!text-rose-500' : '!text-slate-400'}
              title={content.is_favorite ? 'Remove Favorite' : 'Save Favorite'}
            >
              <Heart className={`w-4 h-4 ${content.is_favorite ? 'fill-rose-500' : ''}`} />
            </Button>
          )}

          {/* Multi-Format Download Dropdown */}
          <div className="relative">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowDownloadMenu(!showDownloadMenu)}
              leftIcon={<Download className="w-3.5 h-3.5" />}
              rightIcon={<ChevronDown className="w-3 h-3 text-slate-400" />}
              title="Download Content"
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
                      downloadAsPdf(content.title, currentDisplay, {
                        toolType: content.tool_type || content.content_type,
                        wordCount: content.word_count,
                      });
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300 rounded-xl transition-all cursor-pointer text-left"
                  >
                    <FileType className="w-4 h-4 text-rose-500" />
                    <span>Download as PDF (.pdf)</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowDownloadMenu(false);
                      downloadAsTxt(content.title, currentDisplay);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300 rounded-xl transition-all cursor-pointer text-left"
                  >
                    <FileText className="w-4 h-4 text-amber-500" />
                    <span>Download as TXT (.txt)</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowDownloadMenu(false);
                      downloadAsMarkdown(content.title, currentDisplay);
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

      {/* Editor / Reader Body */}
      <div className="flex-1 overflow-hidden p-6 flex flex-col">
        {isEditing ? (
          <div className="flex-1 flex flex-col space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold text-indigo-500">
                Editing Mode Active • Live updates preserved
              </span>
              <span>{liveWordCount} words</span>
            </div>
            <textarea
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              className="w-full flex-1 min-h-[460px] p-4 text-sm font-sans leading-relaxed glass-input rounded-2xl custom-scrollbar resize-none selection:bg-indigo-500/30"
              placeholder="Edit your content here..."
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto max-h-[640px] text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-sans whitespace-pre-wrap selection:bg-indigo-500/30 pr-2 custom-scrollbar">
            {content.generated_content || content.generated_text}
          </div>
        )}
      </div>

      {/* Modals */}
      <SEOAnalyzerModal
        isOpen={isSeoModalOpen}
        onClose={() => setIsSeoModalOpen(false)}
        title={content.title}
        content={currentDisplay}
      />

      <ContentDiffModal
        isOpen={isDiffModalOpen}
        onClose={() => setIsDiffModalOpen(false)}
        originalText={originalInputText || content.input_data || content.prompt || ''}
        rewrittenText={currentDisplay}
        title={content.title}
      />
    </div>
  );
};
