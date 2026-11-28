import React, { useState } from 'react';
import { X, GitCompare, ArrowRight, Copy, Check, Sparkles, Layers, FileText } from 'lucide-react';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import toast from 'react-hot-toast';

interface ContentDiffModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalText: string;
  rewrittenText: string;
  title?: string;
}

export const ContentDiffModal: React.FC<ContentDiffModalProps> = ({
  isOpen,
  onClose,
  originalText,
  rewrittenText,
  title = 'Content Comparison',
}) => {
  const [copiedOriginal, setCopiedOriginal] = useState(false);
  const [copiedRewritten, setCopiedRewritten] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'unified'>('split');

  if (!isOpen) return null;

  const originalWords = originalText.trim().split(/\s+/).filter(Boolean).length;
  const rewrittenWords = rewrittenText.trim().split(/\s+/).filter(Boolean).length;
  const wordDelta = rewrittenWords - originalWords;
  const percentageChange = originalWords > 0 ? Math.round((wordDelta / originalWords) * 100) : 0;

  const handleCopy = (text: string, isOriginal: boolean) => {
    navigator.clipboard.writeText(text);
    if (isOriginal) {
      setCopiedOriginal(true);
      setTimeout(() => setCopiedOriginal(false), 2000);
    } else {
      setCopiedRewritten(true);
      setTimeout(() => setCopiedRewritten(false), 2000);
    }
    toast.success('Copied text to clipboard!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-6xl max-h-[92vh] rounded-3xl border border-slate-200/50 dark:border-white/15 p-6 sm:p-8 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200/50 dark:border-white/10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <GitCompare className="w-5 h-5 text-indigo-500" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                Original vs Rewritten Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inspect changes, improvements in rhetoric, tone elevation, and length expansion
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200/50 dark:border-white/5">
              <button
                onClick={() => setViewMode('split')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'split'
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Side-by-Side
              </button>
              <button
                onClick={() => setViewMode('unified')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'unified'
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Stacked
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Delta Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-b border-slate-200/40 dark:border-white/5 flex-shrink-0">
          <div className="px-4 py-2.5 rounded-xl glass-card text-center border border-slate-200/40 dark:border-white/5">
            <span className="text-xs text-slate-400 font-medium">Original Length</span>
            <p className="text-sm font-black text-slate-800 dark:text-slate-200">{originalWords} words</p>
          </div>
          <div className="px-4 py-2.5 rounded-xl glass-card text-center border border-slate-200/40 dark:border-white/5">
            <span className="text-xs text-slate-400 font-medium">Rewritten Length</span>
            <p className="text-sm font-black text-indigo-500">{rewrittenWords} words</p>
          </div>
          <div className="px-4 py-2.5 rounded-xl glass-card text-center border border-slate-200/40 dark:border-white/5">
            <span className="text-xs text-slate-400 font-medium">Length Change</span>
            <p className={`text-sm font-black ${wordDelta >= 0 ? 'text-emerald-500' : 'text-amber-500'}`}>
              {wordDelta >= 0 ? `+${wordDelta}` : wordDelta} words ({percentageChange}%)
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-xl glass-card text-center border border-slate-200/40 dark:border-white/5">
            <span className="text-xs text-slate-400 font-medium">Elevated Quality</span>
            <p className="text-sm font-black text-emerald-500">Gemini 1.5 Pro</p>
          </div>
        </div>

        {/* Comparison Body */}
        <div className="flex-1 overflow-y-auto py-4 pr-1 custom-scrollbar">
          {viewMode === 'split' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
              {/* Left Column: Original */}
              <div className="flex flex-col rounded-2xl glass-card border border-slate-200/60 dark:border-white/5 p-4 overflow-hidden">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/50 dark:border-white/10 mb-3 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Original Draft
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(originalText, true)}
                    leftIcon={
                      copiedOriginal ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {copiedOriginal ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <div className="flex-1 overflow-y-auto text-xs text-slate-600 dark:text-slate-400 font-mono leading-relaxed whitespace-pre-wrap pr-1 custom-scrollbar">
                  {originalText || '(No original text provided)'}
                </div>
              </div>

              {/* Right Column: Rewritten */}
              <div className="flex flex-col rounded-2xl glass-panel border border-indigo-500/40 bg-indigo-500/[0.04] p-4 overflow-hidden shadow-md">
                <div className="flex items-center justify-between pb-3 border-b border-indigo-500/20 mb-3 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      AI Enhanced Version
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy(rewrittenText, false)}
                    leftIcon={
                      copiedRewritten ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {copiedRewritten ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <div className="flex-1 overflow-y-auto text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap pr-1 custom-scrollbar font-normal">
                  {rewrittenText}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl glass-card border border-slate-200/60 dark:border-white/5 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200/40 dark:border-white/5 pb-2">
                  <span className="text-xs font-black uppercase text-slate-400">Original Content</span>
                  <Button variant="ghost" size="sm" onClick={() => handleCopy(originalText, true)}>
                    {copiedOriginal ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                  {originalText}
                </p>
              </div>

              <div className="p-4 rounded-2xl glass-panel border border-indigo-500/40 bg-indigo-500/[0.04] space-y-2">
                <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2">
                  <span className="text-xs font-black uppercase text-indigo-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Rewritten & Polished Content
                  </span>
                  <Button variant="secondary" size="sm" onClick={() => handleCopy(rewrittenText, false)}>
                    {copiedRewritten ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {rewrittenText}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-200/50 dark:border-white/10 flex items-center justify-end gap-3 flex-shrink-0">
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
