import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Wand2,
  Sparkles,
  AlertCircle,
  BookOpen,
  Mail,
  MessageSquare,
  RefreshCw,
  FileText,
  Languages,
  RotateCcw,
  Search,
  Layers,
  CheckCircle2,
  Hash,
  ShoppingBag,
  Video,
  Lightbulb,
  HelpCircle,
  Zap,
  GitCompare,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { contentApi } from '../api/content';
import { templateApi } from '../api/templates';
import { ContentTemplate, GeneratedContent, GenerateContentPayload } from '../types';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { ContentEditor } from '../components/content/ContentEditor';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

export const GeneratorPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const templateSlugParam = searchParams.get('template') || 'blog-generator';

  const { user, deductCredit, refreshUser } = useAuth();

  // Active Tool Slug
  const [activeTool, setActiveTool] = useState<string>(templateSlugParam);

  // Common Language selector state
  const [language, setLanguage] = useState<'English' | 'Bangla'>('English');

  // Tool 1: Blog Generator Inputs
  const [blogTopic, setBlogTopic] = useState('');
  const [blogKeywords, setBlogKeywords] = useState('');
  const [blogTone, setBlogTone] = useState('Professional & Informative');
  const [blogAudience, setBlogAudience] = useState('');
  const [blogLength, setBlogLength] = useState<'short' | 'medium' | 'long'>('medium');

  // Tool 2: Email Generator Inputs
  const [emailPurpose, setEmailPurpose] = useState('');
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailTone, setEmailTone] = useState('Professional');
  const [emailLength, setEmailLength] = useState<'short' | 'medium' | 'long'>('medium');

  // Tool 3: Caption Generator Inputs
  const [captionTopic, setCaptionTopic] = useState('');
  const [captionPlatform, setCaptionPlatform] = useState('Instagram');
  const [captionTone, setCaptionTone] = useState('Catchy & Viral');
  const [captionCount, setCaptionCount] = useState<number>(3);

  // Tool 4: Content Rewrite Inputs
  const [originalContent, setOriginalContent] = useState('');
  const [rewriteStyle, setRewriteStyle] = useState('Professional & Polished');

  // Tool 5: Summarizer Inputs
  const [longText, setLongText] = useState('');
  const [summaryLength, setSummaryLength] = useState('Key Points');

  // Tool 6: Keyword Generator Inputs
  const [seedKeywords, setSeedKeywords] = useState('');
  const [targetMarket, setTargetMarket] = useState('Global');

  // Tool 7: SEO Optimizer Inputs
  const [targetKeyword, setTargetKeyword] = useState('');
  const [existingContent, setExistingContent] = useState('');

  // Tool 8: Grammar Checker Inputs
  const [grammarText, setGrammarText] = useState('');
  const [correctionLevel, setCorrectionLevel] = useState('Standard');

  // Tool 9: Tone Changer Inputs
  const [toneText, setToneText] = useState('');
  const [targetTone, setTargetTone] = useState('Authoritative & Executive');

  // Tool 10: Title & Headline Generator Inputs
  const [headlineTopic, setHeadlineTopic] = useState('');
  const [headlineStyle, setHeadlineStyle] = useState('High CTR & Curiosity');
  const [headlinePlatform, setHeadlinePlatform] = useState('Blog & Web');

  // Tool 11: Hashtag Generator Inputs
  const [hashtagNiche, setHashtagNiche] = useState('');
  const [hashtagPlatform, setHashtagPlatform] = useState('Instagram');
  const [hashtagStrategy, setHashtagStrategy] = useState('Balanced Mix');

  // Tool 12: Product Description Generator Inputs
  const [productName, setProductName] = useState('');
  const [productFeatures, setProductFeatures] = useState('');
  const [salesPlatform, setSalesPlatform] = useState('Shopify');
  const [productAudience, setProductAudience] = useState('');

  // Tool 13: YouTube & Reels Script Generator Inputs
  const [videoTopic, setVideoTopic] = useState('');
  const [videoFormat, setVideoFormat] = useState('Reels / Shorts (60s)');
  const [videoTone, setVideoTone] = useState('Entertaining & Fast-Paced');

  // Tool 14: Bangla ↔ English Translate & Improve Inputs
  const [translateText, setTranslateText] = useState('');
  const [translationDirection, setTranslationDirection] = useState('English to Bangla');
  const [translationNuance, setTranslationNuance] = useState('Conversational & Natural');

  // Tool 15: Content Ideas Generator Inputs
  const [contentNiche, setContentNiche] = useState('');
  const [contentGoal, setContentGoal] = useState('Brand Awareness & Reach');

  // Tool 16: FAQ Generator Inputs
  const [faqTopic, setFaqTopic] = useState('');
  const [faqCount, setFaqCount] = useState<number>(6);

  // Tool 17: Call-to-Action Generator Inputs
  const [ctaOffer, setCtaOffer] = useState('');
  const [ctaGoal, setCtaGoal] = useState('Buy / Order Now');

  // Tool 18: Content Similarity Checker Inputs
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');

  // Execution states
  const [isLoading, setIsLoading] = useState(false);
  const [generatedOutput, setGeneratedOutput] = useState<GeneratedContent | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Tool registry definition
  const tools = [
    { id: 'blog-generator', name: 'Blog Generator', category: 'Writing', icon: BookOpen },
    { id: 'email-generator', name: 'Email Generator', category: 'Marketing', icon: Mail },
    { id: 'caption-generator', name: 'Caption Generator', category: 'Social Media', icon: MessageSquare },
    { id: 'content-rewrite', name: 'Content Rewrite', category: 'Writing', icon: RefreshCw },
    { id: 'summarizer', name: 'AI Summarizer', category: 'Writing', icon: FileText },
    { id: 'keyword-generator', name: 'Keyword Generator', category: 'SEO', icon: Search },
    { id: 'seo-optimizer', name: 'SEO Optimizer', category: 'SEO', icon: Layers },
    { id: 'grammar-checker', name: 'Grammar Checker', category: 'Quality', icon: CheckCircle2 },
    { id: 'tone-changer', name: 'Tone Changer', category: 'Quality', icon: Sparkles },
    { id: 'title-generator', name: 'Title Generator', category: 'Marketing', icon: Zap },
    { id: 'hashtag-generator', name: 'Hashtag Generator', category: 'Social Media', icon: Hash },
    { id: 'product-description', name: 'Product Description', category: 'Sales', icon: ShoppingBag },
    { id: 'video-script', name: 'Video Script', category: 'Video', icon: Video },
    { id: 'translate-improve', name: 'Translate & Improve', category: 'Translation', icon: Languages },
    { id: 'content-ideas', name: 'Content Ideas', category: 'Strategy', icon: Lightbulb },
    { id: 'faq-generator', name: 'FAQ Generator', category: 'Sales', icon: HelpCircle },
    { id: 'cta-generator', name: 'CTA Generator', category: 'Marketing', icon: Zap },
    { id: 'similarity-checker', name: 'Similarity Checker', category: 'Quality', icon: GitCompare },
  ];

  // Sync with URL query parameter
  useEffect(() => {
    if (templateSlugParam && templateSlugParam !== activeTool) {
      setActiveTool(templateSlugParam);
      setValidationError(null);
    }
  }, [templateSlugParam]);

  const handleToolSelect = (slug: string) => {
    setActiveTool(slug);
    setSearchParams({ template: slug });
    setValidationError(null);
  };

  // Build payload based on active tool
  const buildPayload = (): GenerateContentPayload | null => {
    switch (activeTool) {
      case 'blog-generator':
      case 'blog-post':
        if (!blogTopic.trim()) {
          setValidationError('Please enter a blog topic.');
          return null;
        }
        return {
          content_type: 'blog-generator',
          topic: blogTopic.trim(),
          title: `Blog: ${blogTopic.trim()}`,
          keywords: blogKeywords.split(',').map((k) => k.trim()).filter(Boolean),
          tone: blogTone,
          target_audience: blogAudience.trim() || undefined,
          content_length: blogLength,
          language,
        };

      case 'email-generator':
        if (!emailPurpose.trim()) {
          setValidationError('Please specify the email purpose.');
          return null;
        }
        return {
          content_type: 'email-generator',
          email_purpose: emailPurpose.trim(),
          title: `Email: ${emailPurpose.trim()}`,
          recipient: emailRecipient.trim() || 'Client',
          tone: emailTone,
          content_length: emailLength,
          language,
        };

      case 'caption-generator':
        if (!captionTopic.trim()) {
          setValidationError('Please specify the caption topic or angle.');
          return null;
        }
        return {
          content_type: 'caption-generator',
          topic: captionTopic.trim(),
          title: `${captionPlatform} Captions: ${captionTopic.trim()}`,
          social_platform: captionPlatform,
          caption_count: captionCount,
          tone: captionTone,
          language,
        };

      case 'content-rewrite':
        if (!originalContent.trim()) {
          setValidationError('Please provide the text you wish to rewrite.');
          return null;
        }
        return {
          content_type: 'content-rewrite',
          original_content: originalContent.trim(),
          title: `Rewrite: ${rewriteStyle}`,
          rewrite_style: rewriteStyle,
          language,
        };

      case 'summarizer':
        if (!longText.trim()) {
          setValidationError('Please paste the content you wish to summarize.');
          return null;
        }
        return {
          content_type: 'summarizer',
          long_text: longText.trim(),
          title: `Summary (${longText.trim().substring(0, 30)}...)`,
          summary_length: summaryLength,
          language,
        };

      case 'keyword-generator':
        if (!seedKeywords.trim()) {
          setValidationError('Please enter your niche or seed keywords.');
          return null;
        }
        return {
          content_type: 'keyword-generator',
          seed_keywords: seedKeywords.trim(),
          target_market: targetMarket.trim() || 'Global',
          title: `Keywords: ${seedKeywords.trim()}`,
          language,
        };

      case 'seo-optimizer':
        if (!targetKeyword.trim() || !existingContent.trim()) {
          setValidationError('Please provide both the focus keyword and the content to optimize.');
          return null;
        }
        return {
          content_type: 'seo-optimizer',
          target_keyword: targetKeyword.trim(),
          existing_content: existingContent.trim(),
          title: `SEO: ${targetKeyword.trim()}`,
          language,
        };

      case 'grammar-checker':
        if (!grammarText.trim()) {
          setValidationError('Please enter the text to proofread and check.');
          return null;
        }
        return {
          content_type: 'grammar-checker',
          original_content: grammarText.trim(),
          correction_level: correctionLevel,
          title: `Grammar Check (${grammarText.trim().substring(0, 25)}...)`,
          language,
        };

      case 'tone-changer':
        if (!toneText.trim()) {
          setValidationError('Please enter the text you want to transform.');
          return null;
        }
        return {
          content_type: 'tone-changer',
          original_content: toneText.trim(),
          target_tone: targetTone,
          title: `Tone Shift: ${targetTone}`,
          language,
        };

      case 'title-generator':
        if (!headlineTopic.trim()) {
          setValidationError('Please enter the article or video topic.');
          return null;
        }
        return {
          content_type: 'title-generator',
          topic: headlineTopic.trim(),
          headline_style: headlineStyle,
          headline_platform: headlinePlatform,
          title: `Headlines: ${headlineTopic.trim()}`,
          language,
        };

      case 'hashtag-generator':
        if (!hashtagNiche.trim()) {
          setValidationError('Please enter the topic or niche for hashtags.');
          return null;
        }
        return {
          content_type: 'hashtag-generator',
          hashtag_niche: hashtagNiche.trim(),
          social_platform: hashtagPlatform,
          hashtag_strategy: hashtagStrategy,
          title: `Hashtags: ${hashtagNiche.trim()}`,
          language,
        };

      case 'product-description':
        if (!productName.trim() || !productFeatures.trim()) {
          setValidationError('Please enter product name and key features.');
          return null;
        }
        return {
          content_type: 'product-description',
          product_name: productName.trim(),
          product_features: productFeatures.trim(),
          sales_platform: salesPlatform,
          target_audience: productAudience.trim() || undefined,
          title: `Product: ${productName.trim()}`,
          language,
        };

      case 'video-script':
        if (!videoTopic.trim()) {
          setValidationError('Please enter the video topic or premise.');
          return null;
        }
        return {
          content_type: 'video-script',
          video_topic: videoTopic.trim(),
          video_format: videoFormat,
          tone: videoTone,
          title: `Script: ${videoTopic.trim()}`,
          language,
        };

      case 'translate-improve':
        if (!translateText.trim()) {
          setValidationError('Please enter the text you want translated and improved.');
          return null;
        }
        return {
          content_type: 'translate-improve',
          original_content: translateText.trim(),
          translation_direction: translationDirection,
          translation_nuance: translationNuance,
          title: `Translate: ${translationDirection}`,
          language: translationDirection.includes('to Bangla') ? 'Bangla' : 'English',
        };

      case 'content-ideas':
        if (!contentNiche.trim()) {
          setValidationError('Please specify your industry or niche.');
          return null;
        }
        return {
          content_type: 'content-ideas',
          content_niche: contentNiche.trim(),
          content_goal: contentGoal,
          title: `Content Ideas: ${contentNiche.trim()}`,
          language,
        };

      case 'faq-generator':
        if (!faqTopic.trim()) {
          setValidationError('Please describe the product, service, or topic for the FAQs.');
          return null;
        }
        return {
          content_type: 'faq-generator',
          faq_topic: faqTopic.trim(),
          faq_count: faqCount,
          title: `FAQs: ${faqTopic.trim()}`,
          language,
        };

      case 'cta-generator':
        if (!ctaOffer.trim()) {
          setValidationError('Please enter the offer or product for the Call-to-Action.');
          return null;
        }
        return {
          content_type: 'cta-generator',
          cta_offer: ctaOffer.trim(),
          cta_goal: ctaGoal,
          title: `CTAs: ${ctaOffer.trim()}`,
          language,
        };

      case 'similarity-checker':
        if (!textA.trim() || !textB.trim()) {
          setValidationError('Please provide both Text A and Text B to compare.');
          return null;
        }
        return {
          content_type: 'similarity-checker',
          text_a: textA.trim(),
          text_b: textB.trim(),
          title: 'Content Similarity Analysis',
          language,
        };

      default:
        return {
          content_type: activeTool,
          title: blogTopic || 'Generated AI Content',
          prompt: blogTopic,
          language,
        };
    }
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setValidationError(null);

    const payload = buildPayload();
    if (!payload) return;

    if (user?.role !== 'admin' && (user?.credits ?? 0) <= 0) {
      toast.error('You have exhausted your generation credits. Please upgrade your plan.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await contentApi.generate(payload);
      setGeneratedOutput(result);
      if (user?.role !== 'admin') {
        deductCredit();
      }
      toast.success(
        language === 'Bangla'
          ? 'কনটেন্ট সফলভাবে তৈরি হয়েছে! সংরক্ষণ করতে "Save Content" ক্লিক করুন।'
          : 'Content generated! Click "Save Content" to save to your library.'
      );
      if (user?.role !== 'admin') {
        refreshUser();
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        'Generation failed. Please try again.';
      toast.error(msg);
      setValidationError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = () => {
    handleGenerate();
  };

  const handleFavoriteToggle = async (id: number, currentStatus: boolean) => {
    if (!generatedOutput || !id || generatedOutput.is_saved === false) {
      setGeneratedOutput((prev) =>
        prev ? { ...prev, is_favorite: !currentStatus } : prev
      );
      toast.success(
        !currentStatus
          ? 'Marked as favorite (click "Save Content" to persist)'
          : 'Removed favorite mark'
      );
      return;
    }
    try {
      const updated = await contentApi.update(id, { is_favorite: !currentStatus });
      setGeneratedOutput(updated);
      toast.success(!currentStatus ? 'Saved to favorites!' : 'Removed from favorites');
    } catch {
      toast.error('Could not update favorite');
    }
  };

  const currentToolMeta = tools.find((t) => t.id === activeTool) || tools[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/50 dark:border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Wand2 className="w-5 h-5 text-indigo-500" />
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {currentToolMeta.name}
            </h1>
            <Badge variant="indigo" size="sm">
              Gemini 1.5 &bull; {currentToolMeta.category}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generate AI output on demand and click &quot;Save Content&quot; when you want to keep it in your library.
          </p>
        </div>

        {/* Multilingual Switcher */}
        <div className="flex items-center gap-2 p-1 rounded-2xl glass-card border border-indigo-500/20 bg-slate-100/60 dark:bg-slate-900/60">
          <Languages className="w-4 h-4 text-indigo-500 ml-2" />
          <button
            type="button"
            onClick={() => setLanguage('English')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              language === 'English'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('Bangla')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              language === 'Bangla'
                ? 'bg-gradient-to-r from-indigo-500 to-pink-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            বাংলা (Bangla)
          </button>
        </div>
      </div>

      {/* 2. Horizontal Scrollable Tool Selector Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {tools.map((t) => {
          const Icon = t.icon;
          const isSelected = activeTool === t.id || (activeTool === 'blog-post' && t.id === 'blog-generator');
          return (
            <button
              key={t.id}
              onClick={() => handleToolSelect(t.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected
                  ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/40 shadow-sm font-bold'
                  : 'glass-card text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{t.name}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Main Split View: Specialized Tool Forms & Output Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form Column */}
        <div className="lg:col-span-5 space-y-6">
          <Card padding="lg">
            <form onSubmit={handleGenerate} className="space-y-4">
              {validationError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-500 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{validationError}</span>
                </div>
              )}

              {/* 1. Blog Generator */}
              {(activeTool === 'blog-generator' || activeTool === 'blog-post') && (
                <>
                  <Input
                    label="Blog Topic"
                    placeholder="e.g. 5 AI Trends Transforming SaaS in 2026"
                    value={blogTopic}
                    onChange={(e) => setBlogTopic(e.target.value)}
                    required
                  />
                  <Input
                    label="Target Keywords (comma separated)"
                    placeholder="e.g. AI automation, workflow, productivity"
                    value={blogKeywords}
                    onChange={(e) => setBlogKeywords(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Tone</label>
                      <select value={blogTone} onChange={(e) => setBlogTone(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Professional & Informative">Professional</option>
                        <option value="Conversational & Engaging">Conversational</option>
                        <option value="Persuasive & High-Impact">Persuasive</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Length</label>
                      <select value={blogLength} onChange={(e) => setBlogLength(e.target.value as any)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="short">Short (~500w)</option>
                        <option value="medium">Medium (~1000w)</option>
                        <option value="long">Long (~1800w)</option>
                      </select>
                    </div>
                  </div>
                  <Input label="Target Audience" placeholder="e.g. Founders, Marketers" value={blogAudience} onChange={(e) => setBlogAudience(e.target.value)} />
                </>
              )}

              {/* 2. Email Generator */}
              {activeTool === 'email-generator' && (
                <>
                  <Input label="Email Purpose" placeholder="e.g. Cold outreach to offer SaaS trial" value={emailPurpose} onChange={(e) => setEmailPurpose(e.target.value)} required />
                  <Input label="Recipient" placeholder="e.g. Marketing Director" value={emailRecipient} onChange={(e) => setEmailRecipient(e.target.value)} />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Tone</label>
                      <select value={emailTone} onChange={(e) => setEmailTone(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Professional & Polite">Professional</option>
                        <option value="Persuasive & Direct">Persuasive</option>
                        <option value="Friendly & Casual">Friendly</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Length</label>
                      <select value={emailLength} onChange={(e) => setEmailLength(e.target.value as any)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="short">Short</option>
                        <option value="medium">Standard</option>
                        <option value="long">Detailed</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* 3. Caption Generator */}
              {activeTool === 'caption-generator' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Platform</label>
                    <select value={captionPlatform} onChange={(e) => setCaptionPlatform(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                      <option value="Instagram">Instagram</option>
                      <option value="LinkedIn">LinkedIn</option>
                      <option value="Twitter/X">Twitter / X</option>
                      <option value="TikTok">TikTok</option>
                      <option value="Facebook">Facebook</option>
                    </select>
                  </div>
                  <Input label="Topic / Angle" placeholder="e.g. Announcing our 2.0 dashboard update" value={captionTopic} onChange={(e) => setCaptionTopic(e.target.value)} required />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Tone</label>
                      <select value={captionTone} onChange={(e) => setCaptionTone(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Catchy & Viral">Catchy & Viral</option>
                        <option value="Professional & Authority">Professional</option>
                        <option value="Humorous & Relatable">Humorous</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Count</label>
                      <select value={captionCount} onChange={(e) => setCaptionCount(Number(e.target.value))} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value={1}>1 Option</option>
                        <option value={3}>3 Options</option>
                        <option value={5}>5 Options</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* 4. Content Rewrite */}
              {activeTool === 'content-rewrite' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Original Text</label>
                    <textarea rows={5} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Paste draft text to rewrite..." value={originalContent} onChange={(e) => setOriginalContent(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Rewrite Style</label>
                    <select value={rewriteStyle} onChange={(e) => setRewriteStyle(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                      <option value="Professional & Polished">Professional & Polished</option>
                      <option value="Conversational & Friendly">Conversational & Friendly</option>
                      <option value="High-Converting Persuasive">High-Converting Persuasive</option>
                      <option value="Simplified (ELI5)">Simplified & Clear</option>
                      <option value="Creative Storytelling">Creative Storytelling</option>
                    </select>
                  </div>
                </>
              )}

              {/* 5. Summarizer */}
              {activeTool === 'summarizer' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Source Content</label>
                    <textarea rows={6} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Paste articles, transcripts, or meeting notes..." value={longText} onChange={(e) => setLongText(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Format Depth</label>
                    <select value={summaryLength} onChange={(e) => setSummaryLength(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                      <option value="Key Points">Key Takeaways (Bullets + Summary)</option>
                      <option value="Short">Short TL;DR Paragraph</option>
                      <option value="Detailed">Executive Summary with Action Steps</option>
                    </select>
                  </div>
                </>
              )}

              {/* 6. AI Keyword Generator */}
              {activeTool === 'keyword-generator' && (
                <>
                  <Input label="Seed Topic or Niche" placeholder="e.g. AI Content Generator SaaS" value={seedKeywords} onChange={(e) => setSeedKeywords(e.target.value)} required />
                  <Input label="Target Market / Region" placeholder="e.g. North America, Global, Bangladesh" value={targetMarket} onChange={(e) => setTargetMarket(e.target.value)} />
                </>
              )}

              {/* 7. AI SEO Optimizer */}
              {activeTool === 'seo-optimizer' && (
                <>
                  <Input label="Target Focus Keyword" placeholder="e.g. generative AI copywriting" value={targetKeyword} onChange={(e) => setTargetKeyword(e.target.value)} required />
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Existing Content / Page Text</label>
                    <textarea rows={5} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Paste webpage text to audit & optimize..." value={existingContent} onChange={(e) => setExistingContent(e.target.value)} required />
                  </div>
                </>
              )}

              {/* 8. AI Grammar and Spell Checker */}
              {activeTool === 'grammar-checker' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Text to Proofread</label>
                    <textarea rows={5} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Paste English or Bangla text to check for grammar, spelling, and phrasing errors..." value={grammarText} onChange={(e) => setGrammarText(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Strictness Level</label>
                    <select value={correctionLevel} onChange={(e) => setCorrectionLevel(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                      <option value="Standard">Standard (General Business)</option>
                      <option value="Strict">Strict (Flawless Formal)</option>
                      <option value="Academic">Academic / Research Paper</option>
                    </select>
                  </div>
                </>
              )}

              {/* 9. AI Tone Changer */}
              {activeTool === 'tone-changer' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Original Copy</label>
                    <textarea rows={5} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Paste your text to shift its tone..." value={toneText} onChange={(e) => setToneText(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Desired Tone</label>
                    <select value={targetTone} onChange={(e) => setTargetTone(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                      <option value="Authoritative & Executive">Authoritative & Executive</option>
                      <option value="Casual & Friendly">Casual & Friendly</option>
                      <option value="Empathetic & Caring">Empathetic & Caring</option>
                      <option value="Witty & Humorous">Witty & Humorous</option>
                      <option value="Luxury & Exclusive">Luxury & Exclusive</option>
                      <option value="Urgent & Action-Driven">Urgent & Action-Driven</option>
                    </select>
                  </div>
                </>
              )}

              {/* 10. AI Title and Headline Generator */}
              {activeTool === 'title-generator' && (
                <>
                  <Input label="Topic or Article Concept" placeholder="e.g. How to Scale an Agency with AI" value={headlineTopic} onChange={(e) => setHeadlineTopic(e.target.value)} required />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Headline Style</label>
                      <select value={headlineStyle} onChange={(e) => setHeadlineStyle(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="High CTR & Curiosity">Curiosity Gap</option>
                        <option value="Direct Benefit & Value">Direct Benefit</option>
                        <option value="Numbers & Listicle">Listicle</option>
                        <option value="Contrarian & Shocking">Contrarian</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Platform</label>
                      <select value={headlinePlatform} onChange={(e) => setHeadlinePlatform(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Blog & Web">Blog Article</option>
                        <option value="YouTube Video">YouTube Title</option>
                        <option value="Email Subject">Email Subject Line</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* 11. AI Hashtag Generator */}
              {activeTool === 'hashtag-generator' && (
                <>
                  <Input label="Niche or Post Theme" placeholder="e.g. Web Development Tips, Fitness Coaching" value={hashtagNiche} onChange={(e) => setHashtagNiche(e.target.value)} required />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Platform</label>
                      <select value={hashtagPlatform} onChange={(e) => setHashtagPlatform(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Instagram">Instagram</option>
                        <option value="TikTok">TikTok</option>
                        <option value="Twitter/X">Twitter / X</option>
                        <option value="LinkedIn">LinkedIn</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Strategy</label>
                      <select value={hashtagStrategy} onChange={(e) => setHashtagStrategy(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Balanced Mix">Balanced Mix</option>
                        <option value="Viral & High Reach">High Reach Viral</option>
                        <option value="Niche Community">Niche Community</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* 12. AI Product Description Generator */}
              {activeTool === 'product-description' && (
                <>
                  <Input label="Product Name" placeholder="e.g. Ergonomic Wireless Mechanical Keyboard" value={productName} onChange={(e) => setProductName(e.target.value)} required />
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Key Features & Specs</label>
                    <textarea rows={4} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="e.g. Bluetooth 5.2, hot-swappable switches, 4000mAh battery, aluminum frame..." value={productFeatures} onChange={(e) => setProductFeatures(e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Store Platform</label>
                      <select value={salesPlatform} onChange={(e) => setSalesPlatform(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Shopify">Shopify Store</option>
                        <option value="Amazon">Amazon Listing</option>
                        <option value="Etsy">Etsy Handmade</option>
                      </select>
                    </div>
                    <Input label="Target Customer" placeholder="e.g. Remote workers, Gamers" value={productAudience} onChange={(e) => setProductAudience(e.target.value)} />
                  </div>
                </>
              )}

              {/* 13. YouTube & Reels Script Generator */}
              {activeTool === 'video-script' && (
                <>
                  <Input label="Video Topic / Concept" placeholder="e.g. How I Built a Full Stack SaaS in 7 Days" value={videoTopic} onChange={(e) => setVideoTopic(e.target.value)} required />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Format</label>
                      <select value={videoFormat} onChange={(e) => setVideoFormat(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Reels / Shorts (60s)">Reels / Shorts (60s)</option>
                        <option value="Long-form YouTube (5-10m)">Long-form YouTube (5-10m)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Video Tone</label>
                      <select value={videoTone} onChange={(e) => setVideoTone(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Entertaining & Fast-Paced">Fast-Paced Hook</option>
                        <option value="Educational & Step-by-Step">Educational</option>
                        <option value="Storytelling & Inspiring">Storytelling</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* 14. Bangla ↔ English Translate and Improve */}
              {activeTool === 'translate-improve' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Direction</label>
                      <select value={translationDirection} onChange={(e) => setTranslationDirection(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="English to Bangla">English ➔ বাংলা (Bangla)</option>
                        <option value="Bangla to English">বাংলা (Bangla) ➔ English</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Nuance</label>
                      <select value={translationNuance} onChange={(e) => setTranslationNuance(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                        <option value="Conversational & Natural">Conversational</option>
                        <option value="Professional / Business">Professional</option>
                        <option value="Poetic & Creative">Creative</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Source Text</label>
                    <textarea rows={5} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Enter text in English or Bangla to translate and elevate..." value={translateText} onChange={(e) => setTranslateText(e.target.value)} required />
                  </div>
                </>
              )}

              {/* 15. AI Content Ideas Generator */}
              {activeTool === 'content-ideas' && (
                <>
                  <Input label="Niche or Industry" placeholder="e.g. EdTech, B2B SaaS, Personal Finance" value={contentNiche} onChange={(e) => setContentNiche(e.target.value)} required />
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Content Goal</label>
                    <select value={contentGoal} onChange={(e) => setContentGoal(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                      <option value="Brand Awareness & Organic Reach">Brand Awareness & Organic Reach</option>
                      <option value="Lead Generation & Conversions">Lead Generation & Conversions</option>
                      <option value="Educating & Community Building">Education & Community Building</option>
                    </select>
                  </div>
                </>
              )}

              {/* 16. AI FAQ Generator */}
              {activeTool === 'faq-generator' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Product / Service Context</label>
                    <textarea rows={4} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Describe the offering, target audience, pricing, and key features..." value={faqTopic} onChange={(e) => setFaqTopic(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Questions Count</label>
                    <select value={faqCount} onChange={(e) => setFaqCount(Number(e.target.value))} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                      <option value={5}>5 Core FAQs</option>
                      <option value={8}>8 Comprehensive FAQs</option>
                      <option value={10}>10 In-Depth FAQs</option>
                    </select>
                  </div>
                </>
              )}

              {/* 17. AI Call-to-Action Generator */}
              {activeTool === 'cta-generator' && (
                <>
                  <Input label="Product or Value Offer" placeholder="e.g. Free 14-day trial of OmniGen AI SaaS" value={ctaOffer} onChange={(e) => setCtaOffer(e.target.value)} required />
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Action Goal</label>
                    <select value={ctaGoal} onChange={(e) => setCtaGoal(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs glass-input">
                      <option value="Buy / Order Now">Buy / Order Now</option>
                      <option value="Book a Discovery Call">Book a Discovery Call</option>
                      <option value="Sign Up for Free">Sign Up for Free</option>
                      <option value="Download Lead Magnet">Download Lead Magnet</option>
                    </select>
                  </div>
                </>
              )}

              {/* 18. Content Similarity Checker */}
              {activeTool === 'similarity-checker' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Text A (Original / Source)</label>
                    <textarea rows={4} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Paste the reference or original text..." value={textA} onChange={(e) => setTextA(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300">Text B (Comparison Text)</label>
                    <textarea rows={4} className="w-full rounded-xl p-3 text-xs glass-input" placeholder="Paste the text to compare for similarity and duplicate phrasing..." value={textB} onChange={(e) => setTextB(e.target.value)} required />
                  </div>
                </>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isLoading}
                  leftIcon={<Sparkles className="w-4 h-4" />}
                >
                  Generate in {language} {user?.role === 'admin' ? '(Unlimited)' : '(1 Credit)'}
                </Button>

                {generatedOutput && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    onClick={handleRegenerate}
                    isLoading={isLoading}
                    title="Regenerate"
                    leftIcon={<RotateCcw className="w-4 h-4" />}
                  >
                    Regenerate
                  </Button>
                )}
              </div>
            </form>
          </Card>
        </div>

        {/* Right Output Column */}
        <div className="lg:col-span-7 min-h-[500px]">
          <ContentEditor
            content={generatedOutput}
            originalInputText={
              originalContent ||
              existingContent ||
              grammarText ||
              toneText ||
              translateText ||
              longText ||
              textA ||
              blogTopic
            }
            onFavoriteToggle={handleFavoriteToggle}
            onRegenerate={handleRegenerate}
            onContentSaved={(updated) => setGeneratedOutput(updated)}
            isRegenerating={isLoading}
          />
        </div>
      </div>
    </div>
  );
};
