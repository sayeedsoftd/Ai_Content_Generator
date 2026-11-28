import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Coins,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Sun,
  Moon,
  Wand2,
  BookOpen,
  Mail,
  MessageSquare,
  RefreshCw,
  FileText,
  Search,
  History,
  Heart,
  Settings,
  ShieldAlert,
  CreditCard
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { Button } from '../common/Button';

interface NavbarProps {
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const displayName = user?.name || user?.email?.split('@')[0] || 'Creator';
  const avatarLetter = (user?.name ? user.name[0] : user?.email ? user.email[0] : 'U').toUpperCase();

  const mobileTools = [
    { name: 'Dashboard', path: '/app', icon: LayoutDashboard },
    { name: 'Blog Generator', path: '/app/generator?template=blog-generator', icon: BookOpen },
    { name: 'Email Generator', path: '/app/generator?template=email-generator', icon: Mail },
    { name: 'Caption Generator', path: '/app/generator?template=caption-generator', icon: MessageSquare },
    { name: 'Content Rewrite', path: '/app/generator?template=content-rewrite', icon: RefreshCw },
    { name: 'AI Summarizer', path: '/app/generator?template=summarizer', icon: FileText },
    { name: 'SEO Tools', path: '/app/generator?template=seo-tools', icon: Search },
    { name: 'Content Tools', path: '/app/generator?template=content-tools', icon: Sparkles },
    { name: 'Content History', path: '/app/history', icon: History },
    { name: 'Favorites', path: '/app/history?filter=favorites', icon: Heart },
    { name: 'Plans & Billing', path: '/app/subscription', icon: CreditCard },
    { name: 'Settings', path: '/app/settings', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/50 dark:border-white/10 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left Side: Brand & Sidebar Toggle */}
        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              onClick={() => {
                if (onToggleSidebar) onToggleSidebar();
                setMobileMenuOpen(!mobileMenuOpen);
              }}
              className="lg:hidden p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
              title="Open Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          )}

          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-0.5 shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-200">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-indigo-400" />
              </div>
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
              Omni<span className="gradient-text font-black">Gen</span>
              <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 rounded border border-indigo-500/30">
                AI
              </span>
            </span>
          </Link>
        </div>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-6">
          <Link to="/" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white transition-colors">
            Home
          </Link>
          <a href="/#features" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white transition-colors">
            Features
          </a>
          {isAuthenticated ? (
            <Link to="/app/subscription" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white transition-colors flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-indigo-500" />
              Plans & Billing
            </Link>
          ) : (
            <a href="/#pricing" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white transition-colors">
              Pricing
            </a>
          )}
          {isAuthenticated && (
            <Link to="/app" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5">
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </Link>
          )}
          {isAuthenticated && user?.role === 'admin' && (
            <Link
              to="/admin/dashboard"
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 transition-all flex items-center gap-1.5 shadow-sm"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Admin Panel
            </Link>
          )}
        </nav>

        {/* Desktop User Actions & Theme Toggle */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
            title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2.5">
              {/* Credit Balance Badge */}
              {user.role === 'admin' ? (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-bold shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Unlimited Credits</span>
                </div>
              ) : (
                <Link
                  to="/app/subscription"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-500/20 transition-all cursor-pointer shadow-sm group"
                  title="View Subscription & Top up Credits"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-12 transition-transform" />
                  <span>{user.credits} Credits</span>
                </Link>
              )}

              {/* User Profile Pill */}
              <Link
                to="/app/settings"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl glass-card text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {user.profile_image ? (
                  <img
                    src={user.profile_image}
                    alt={displayName}
                    className="w-6 h-6 rounded-full object-cover border border-indigo-400/30"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-white font-bold text-[10px]">
                    {avatarLetter}
                  </div>
                )}
                <span className="max-w-[100px] truncate hidden md:inline">{displayName}</span>
              </Link>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="!text-slate-400 hover:!text-rose-500"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                Sign In
              </Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/register')}>
                Get Started
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer (Responsive Navigation) */}
      {mobileMenuOpen && (
        <div className="lg:hidden glass-panel border-b border-slate-200/50 dark:border-white/10 px-4 pt-3 pb-6 max-h-[80vh] overflow-y-auto space-y-3 animate-in slide-in-from-top-2">
          {isAuthenticated ? (
            <>
              <div className="p-3 rounded-xl glass-card flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center text-white font-bold text-xs">
                    {avatarLetter}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{displayName}</h4>
                    <p className="text-[10px] text-slate-500">{user?.email}</p>
                  </div>
                </div>
                <div className={`flex items-center gap-1 text-xs font-semibold ${user?.role === 'admin' ? 'text-emerald-500 font-bold' : 'text-indigo-500'}`}>
                  {user?.role === 'admin' ? <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> : <Coins className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{user?.role === 'admin' ? 'Unlimited Credits' : `${user?.credits} Credits`}</span>
                </div>
              </div>

              <div className="space-y-1">
                {user?.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 mb-2"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-500" />
                    <span>Admin Control Center</span>
                  </Link>
                )}
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-1">
                  Sidebar Navigation
                </p>
                {mobileTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <Link
                      key={tool.name}
                      to={tool.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                    >
                      <Icon className="w-4 h-4 text-indigo-500" />
                      <span>{tool.name}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-200/50 dark:border-white/10 flex justify-between items-center">
                <button
                  onClick={toggleTheme}
                  className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
                  <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                >
                  Log Out
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-2 pt-2">
              <Button variant="secondary" className="w-full" onClick={() => { navigate('/login'); setMobileMenuOpen(false); }}>
                Sign In
              </Button>
              <Button variant="primary" className="w-full" onClick={() => { navigate('/register'); setMobileMenuOpen(false); }}>
                Get Started Free
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
