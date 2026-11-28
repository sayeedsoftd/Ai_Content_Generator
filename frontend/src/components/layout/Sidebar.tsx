import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Mail,
  MessageSquare,
  RefreshCw,
  FileText,
  Search,
  Sparkles,
  History,
  Heart,
  Settings,
  LogOut,
  Coins,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Video,
  Hash,
  ShoppingBag,
  Languages,
  CheckCircle2,
  Lightbulb,
  HelpCircle,
  Zap,
  GitCompare,
  Layers,
  ChevronDown,
  ShieldCheck,
  CreditCard
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onMobileClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed = false,
  onToggleCollapse,
  onMobileClose,
}) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    creation: true,
    advanced: true,
    optimization: true,
  });

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleLogout = async () => {
    if (onMobileClose) onMobileClose();
    await logout();
    navigate('/login');
  };

  // 1. Core Creation Tools
  const coreTools = [
    { name: 'Dashboard', path: '/app', icon: LayoutDashboard },
    { name: 'Blog Generator', path: '/app/generator?template=blog-generator', icon: BookOpen, slug: 'blog-generator' },
    { name: 'Email Generator', path: '/app/generator?template=email-generator', icon: Mail, slug: 'email-generator' },
    { name: 'Caption Generator', path: '/app/generator?template=caption-generator', icon: MessageSquare, slug: 'caption-generator' },
    { name: 'Content Rewrite', path: '/app/generator?template=content-rewrite', icon: RefreshCw, slug: 'content-rewrite' },
    { name: 'Summarizer', path: '/app/generator?template=summarizer', icon: FileText, slug: 'summarizer' },
  ];

  // 2. Advanced Marketing & SEO Tools
  const advancedTools = [
    { name: 'Keyword Generator', path: '/app/generator?template=keyword-generator', icon: Search, slug: 'keyword-generator' },
    { name: 'SEO Optimizer', path: '/app/generator?template=seo-optimizer', icon: Layers, slug: 'seo-optimizer' },
    { name: 'Title & Headline', path: '/app/generator?template=title-generator', icon: Sparkles, slug: 'title-generator' },
    { name: 'Hashtag Generator', path: '/app/generator?template=hashtag-generator', icon: Hash, slug: 'hashtag-generator' },
    { name: 'Product Description', path: '/app/generator?template=product-description', icon: ShoppingBag, slug: 'product-description' },
    { name: 'YouTube / Reels Script', path: '/app/generator?template=video-script', icon: Video, slug: 'video-script' },
    { name: 'Content Ideas', path: '/app/generator?template=content-ideas', icon: Lightbulb, slug: 'content-ideas' },
    { name: 'FAQ Generator', path: '/app/generator?template=faq-generator', icon: HelpCircle, slug: 'faq-generator' },
    { name: 'Call-to-Action (CTA)', path: '/app/generator?template=cta-generator', icon: Zap, slug: 'cta-generator' },
  ];

  // 3. Language, Quality & Grammar
  const optimizationTools = [
    { name: 'Translate & Improve', path: '/app/generator?template=translate-improve', icon: Languages, slug: 'translate-improve' },
    { name: 'Grammar & Spell Check', path: '/app/generator?template=grammar-checker', icon: CheckCircle2, slug: 'grammar-checker' },
    { name: 'Tone Changer', path: '/app/generator?template=tone-changer', icon: Sparkles, slug: 'tone-changer' },
    { name: 'Similarity Checker', path: '/app/generator?template=similarity-checker', icon: GitCompare, slug: 'similarity-checker' },
  ];

  // 4. Library & Settings
  const libraryNav = [
    { name: 'Plans & Billing', path: '/app/subscription', icon: CreditCard },
    { name: 'Content History', path: '/app/history', icon: History },
    { name: 'Favorites', path: '/app/history?filter=favorites', icon: Heart, isFavorite: true },
    { name: 'Settings', path: '/app/settings', icon: Settings },
  ];

  const isActiveLink = (path: string, slug?: string, isFav?: boolean) => {
    if (path === '/app') {
      return location.pathname === '/app';
    }
    if (isFav) {
      return location.pathname === '/app/history' && location.search.includes('favorites');
    }
    if (slug) {
      return location.pathname === '/app/generator' && location.search.includes(slug);
    }
    return location.pathname === path && !location.search.includes('favorites');
  };

  const renderNavGroup = (items: any[]) => (
    <div className="space-y-0.5">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActiveLink(item.path, item.slug, item.isFavorite);
        return (
          <NavLink
            key={item.name}
            to={item.path}
            onClick={onMobileClose}
            className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              active
                ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-semibold border border-indigo-500/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-white/5'
            }`}
            title={isCollapsed ? item.name : undefined}
          >
            <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${item.isFavorite ? 'text-rose-500' : 'text-indigo-500/80 dark:text-indigo-400'}`} />
            {!isCollapsed && <span className="truncate">{item.name}</span>}
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <aside
      className={`glass-panel border-r border-slate-200/50 dark:border-white/10 flex flex-col justify-between transition-all duration-300 ease-in-out select-none ${
        isCollapsed ? 'w-20' : 'w-64'
      } p-3.5 h-[calc(100vh-4rem)] sticky top-16 z-30`}
    >
      <div className="space-y-4 overflow-y-auto pr-1">
        {/* Collapse toggle (Desktop) */}
        {onToggleCollapse && (
          <div className="hidden lg:flex items-center justify-between pb-2 border-b border-slate-200/50 dark:border-white/5">
            {!isCollapsed && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                AI Platform Tools
              </span>
            )}
            <button
              onClick={onToggleCollapse}
              className="p-1 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer ml-auto"
              title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        )}

        {/* 1. Core Creation Tools */}
        <div className="space-y-1">
          {!isCollapsed && (
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-0.5">
              Core Studio
            </p>
          )}
          {renderNavGroup(coreTools)}
        </div>

        {/* 2. Marketing & SEO Tools */}
        <div className="space-y-1">
          {!isCollapsed && (
            <button
              onClick={() => toggleSection('advanced')}
              className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 hover:text-indigo-500 transition-colors cursor-pointer"
            >
              <span>Marketing & SEO</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${expandedSections.advanced ? 'rotate-180' : ''}`} />
            </button>
          )}
          {(isCollapsed || expandedSections.advanced) && renderNavGroup(advancedTools)}
        </div>

        {/* 3. Language & Optimization */}
        <div className="space-y-1">
          {!isCollapsed && (
            <button
              onClick={() => toggleSection('optimization')}
              className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 hover:text-indigo-500 transition-colors cursor-pointer"
            >
              <span>Quality & Translate</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${expandedSections.optimization ? 'rotate-180' : ''}`} />
            </button>
          )}
          {(isCollapsed || expandedSections.optimization) && renderNavGroup(optimizationTools)}
        </div>

        {/* 4. Library & Settings */}
        <div className="space-y-1">
          {!isCollapsed && (
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-0.5">
              Workspace
            </p>
          )}
          {renderNavGroup(libraryNav)}

          {user?.role === 'admin' && (
            <div className="pt-2 mt-2 border-t border-slate-200/50 dark:border-white/5">
              <NavLink
                to="/admin/dashboard"
                onClick={onMobileClose}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all"
                title={isCollapsed ? 'Admin Control Center' : undefined}
              >
                <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0 text-rose-500" />
                {!isCollapsed && <span className="truncate">Admin Panel</span>}
              </NavLink>
            </div>
          )}
        </div>
      </div>

      {/* Footer Area: Credits & Controls */}
      <div className="pt-3 border-t border-slate-200/50 dark:border-white/5 space-y-2.5">
        {!isCollapsed ? (
          user?.role === 'admin' ? (
            <div className="p-2.5 rounded-xl glass-card border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-slate-900/40 to-slate-950/40 shadow-sm">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Credits
                  </span>
                </div>
                <span className="text-[10px] font-black text-emerald-400 flex items-center gap-1">
                  <span>Unlimited</span>
                  <span className="text-xs">∞</span>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-300 font-semibold mt-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Unlimited AI Access</span>
              </div>
            </div>
          ) : (
            <NavLink
              to="/app/subscription"
              onClick={onMobileClose}
              className="block p-2.5 rounded-xl glass-card border border-indigo-500/20 bg-gradient-to-br from-indigo-950/30 via-slate-900/40 to-slate-950/40 hover:border-indigo-500/40 transition-all group"
              title="Click to manage subscription or purchase credits"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-12 transition-transform" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Credits
                  </span>
                </div>
                <span className="text-[10px] font-bold text-slate-900 dark:text-white group-hover:text-indigo-400 transition-colors">
                  {user?.credits ?? 0} Remaining
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden mb-1">
                <div
                  className="bg-gradient-to-r from-indigo-500 to-pink-500 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(5, ((user?.credits ?? 0) / 50) * 100))}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[9px] text-slate-400 font-medium pt-0.5">
                <span>Tier: {user?.tier || 'Free'}</span>
                <span className="text-indigo-400 hover:underline">Upgrade &rarr;</span>
              </div>
            </NavLink>
          )
        ) : (
          <div
            className="flex flex-col items-center p-1.5 rounded-xl glass-card text-center"
            title={user?.role === 'admin' ? 'Unlimited AI Credits & Access' : `${user?.credits ?? 0} Credits Remaining`}
          >
            {user?.role === 'admin' ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 mb-0.5" />
                <span className="text-[12px] font-black text-emerald-400">
                  ∞
                </span>
              </>
            ) : (
              <>
                <Coins className="w-3.5 h-3.5 text-amber-400 mb-0.5" />
                <span className="text-[11px] font-black text-slate-900 dark:text-white">
                  {user?.credits ?? 0}
                </span>
              </>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-medium glass-button-secondary cursor-pointer transition-colors ${
              isCollapsed ? 'px-0' : ''
            }`}
            title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
            )}
            {!isCollapsed && <span>{isDark ? 'Light' : 'Dark'}</span>}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className={`flex items-center justify-center p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer ${
              isCollapsed ? 'w-full' : ''
            }`}
            title="Log Out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
