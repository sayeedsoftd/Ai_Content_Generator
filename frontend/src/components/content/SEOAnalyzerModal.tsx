import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Search,
  CheckCircle2,
  AlertTriangle,
  Info,
  Copy,
  Check,
  TrendingUp,
  FileText,
  BarChart2,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { analyzeSEO, SEOAnalysisResult } from '../../utils/seoAnalyzer';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import toast from 'react-hot-toast';

interface SEOAnalyzerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string;
}

export const SEOAnalyzerModal: React.FC<SEOAnalyzerModalProps> = ({
  isOpen,
  onClose,
  title,
  content,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'keywords' | 'metadata' | 'readability'>('overview');
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  if (!isOpen) return null;

  const analysis: SEOAnalysisResult = analyzeSEO(title, content);

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-emerald-500 border-emerald-500/40 bg-emerald-500/10';
    if (score >= 70) return 'text-indigo-500 border-indigo-500/40 bg-indigo-500/10';
    if (score >= 50) return 'text-amber-500 border-amber-500/40 bg-amber-500/10';
    return 'text-rose-500 border-rose-500/40 bg-rose-500/10';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-4xl max-h-[90vh] rounded-3xl border border-slate-200/50 dark:border-white/15 p-6 sm:p-8 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200/50 dark:border-white/10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <Search className="w-5 h-5 text-indigo-500" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                Real-Time SEO & Readability Analyzer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Auditing content structure, keyword density, meta suggestions, and search signals
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 pt-4 pb-2 border-b border-slate-200/40 dark:border-white/5 flex-shrink-0 overflow-x-auto">
          {[
            { id: 'overview', label: 'Score & Audit', icon: BarChart2 },
            { id: 'keywords', label: 'Keyword Density', icon: TrendingUp },
            { id: 'metadata', label: 'Title & Meta Suggestions', icon: Sparkles },
            { id: 'readability', label: 'Readability & Flow', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Content */}
        <div className="flex-1 overflow-y-auto py-5 pr-1 space-y-6 custom-scrollbar">
          {/* TAB 1: OVERVIEW & SCORE */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Scorecard Hero */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-5 rounded-2xl glass-card border border-slate-200/60 dark:border-white/5">
                <div className="sm:col-span-4 flex items-center justify-center">
                  <div
                    className={`w-32 h-32 rounded-3xl border-2 flex flex-col items-center justify-center shadow-lg ${getScoreColor(
                      analysis.overallScore
                    )}`}
                  >
                    <span className="text-4xl font-black">{analysis.overallScore}</span>
                    <span className="text-[11px] font-bold uppercase tracking-wider mt-0.5">
                      / 100 SEO Score
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-8 space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={analysis.overallScore >= 70 ? 'emerald' : 'amber'} size="md">
                      Rating: {analysis.grade}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      • {analysis.wordCount} words • {analysis.characterCount} characters
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {analysis.overallScore >= 80
                      ? 'Exceptional Search Optimization'
                      : analysis.overallScore >= 65
                      ? 'Solid Foundation with Growth Opportunities'
                      : 'Needs Strategic SEO Enhancement'}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    This audit analyzes heading distribution (H1/H2), word count depth, keyword
                    saturation, title character bounds, and reading ease for maximum search indexation.
                  </p>
                </div>
              </div>

              {/* Actionable Recommendations Checklist */}
              <div className="space-y-3">
                <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-500" />
                  SEO Improvement Recommendations
                </h4>

                {analysis.recommendations.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    All core on-page SEO signals met! Content is primed for high search visibility.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {analysis.recommendations.map((rec, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl glass-card flex items-start gap-3 border border-slate-200/50 dark:border-white/5"
                      >
                        {rec.priority === 'high' ? (
                          <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                        ) : rec.priority === 'medium' ? (
                          <Info className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span
                              className={`text-[10px] font-bold uppercase px-1.5 py-0.2 rounded ${
                                rec.priority === 'high'
                                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                  : rec.priority === 'medium'
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                  : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                              }`}
                            >
                              {rec.priority} priority
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                            {rec.text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: KEYWORD DENSITY */}
          {activeTab === 'keywords' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    Primary Keyword Frequency & Density
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Target optimal density between 0.8% and 2.5% to rank high without over-optimization.
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200/50 dark:border-white/10 glass-card">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/60 dark:bg-white/5 text-slate-500 dark:text-slate-400 uppercase font-black tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3">Ranked Keyword</th>
                      <th className="p-3 text-center">Frequency</th>
                      <th className="p-3 text-center">Density %</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/40 dark:divide-white/5">
                    {analysis.keywordDensity.map((kw, i) => (
                      <tr key={kw.keyword} className="hover:bg-slate-100/40 dark:hover:bg-white/[0.02]">
                        <td className="p-3 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-indigo-500/10 text-indigo-500 flex items-center justify-center text-[10px] font-black">
                            {i + 1}
                          </span>
                          <span>{kw.keyword}</span>
                        </td>
                        <td className="p-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                          {kw.count}x
                        </td>
                        <td className="p-3 text-center font-bold text-indigo-600 dark:text-indigo-400">
                          {kw.density}%
                        </td>
                        <td className="p-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              kw.status === 'optimal'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : kw.status === 'high'
                                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                : 'bg-slate-200/50 dark:bg-white/10 text-slate-500'
                            }`}
                          >
                            {kw.status === 'optimal'
                              ? 'Optimal (Target)'
                              : kw.status === 'high'
                              ? 'Keyword Stuffing'
                              : 'Under-Represented'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: TITLE & META SUGGESTIONS */}
          {activeTab === 'metadata' && (
            <div className="space-y-6">
              {/* Title Suggestions */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    AI High-CTR SEO Title Suggestions (50-60 Characters)
                  </h4>
                </div>

                <div className="space-y-2">
                  {analysis.titleSuggestions.map((titleSugg, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl glass-card border border-slate-200/50 dark:border-white/5 flex items-center justify-between gap-3 hover:border-indigo-500/40 transition-all"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {titleSugg}
                        </p>
                        <span className="text-[10px] text-slate-400">
                          Length: {titleSugg.length} characters (Optimal for Google)
                        </span>
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleCopyText(titleSugg, `title-${i}`)}
                        leftIcon={
                          copiedIndex === `title-${i}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )
                        }
                      >
                        {copiedIndex === `title-${i}` ? 'Copied' : 'Copy Title'}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Meta Description Suggestions */}
              <div className="space-y-3">
                <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-500" />
                  Search Meta Descriptions (Under 160 Characters)
                </h4>

                <div className="space-y-2">
                  {analysis.metaDescriptionSuggestions.map((meta, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl glass-card border border-slate-200/50 dark:border-white/5 space-y-2"
                    >
                      <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                        "{meta}"
                      </p>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/5">
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {meta.length} / 160 chars
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyText(meta, `meta-${i}`)}
                          leftIcon={
                            copiedIndex === `meta-${i}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )
                          }
                        >
                          {copiedIndex === `meta-${i}` ? 'Copied' : 'Copy Snippet'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: READABILITY */}
          {activeTab === 'readability' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl glass-card text-center border border-slate-200/50 dark:border-white/5">
                  <span className="text-2xl font-black text-indigo-500">
                    {analysis.readability.score}
                  </span>
                  <p className="text-[11px] font-bold text-slate-500 mt-1">Readability Index</p>
                  <p className="text-[10px] text-emerald-500 font-semibold mt-0.5">
                    {analysis.readability.grade}
                  </p>
                </div>

                <div className="p-4 rounded-2xl glass-card text-center border border-slate-200/50 dark:border-white/5">
                  <span className="text-2xl font-black text-indigo-500">
                    {analysis.readability.avgWordsPerSentence}
                  </span>
                  <p className="text-[11px] font-bold text-slate-500 mt-1">Words / Sentence</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">14-18 is optimal</p>
                </div>

                <div className="p-4 rounded-2xl glass-card text-center border border-slate-200/50 dark:border-white/5">
                  <span className="text-2xl font-black text-indigo-500">
                    {analysis.readability.totalParagraphs}
                  </span>
                  <p className="text-[11px] font-bold text-slate-500 mt-1">Total Paragraphs</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Scannable structure</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl glass-card space-y-2 border border-slate-200/50 dark:border-white/5">
                <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                  Readability Observations
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {analysis.readability.notes.map((note, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <ArrowRight className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-200/50 dark:border-white/10 flex items-center justify-end flex-shrink-0">
          <Button variant="primary" size="sm" onClick={onClose}>
            Close SEO Analyzer
          </Button>
        </div>
      </div>
    </div>
  );
};
