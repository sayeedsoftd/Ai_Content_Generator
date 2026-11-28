import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  Wand2,
  BarChart3,
  Activity,
  Settings,
  LogOut,
  Shield,
  Menu,
  X,
  Sun,
  Moon,
  ArrowLeft,
  ChevronRight,
  ExternalLink,
  Sparkles,
  CreditCard,
  Smartphone,
  Tag,
  Coins
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Payment Requests', path: '/admin/payments', icon: CreditCard },
    { name: 'Subscription Plans', path: '/admin/plans', icon: Tag },
    { name: 'Payment Methods', path: '/admin/payment-methods', icon: Smartphone },
    { name: 'Tool Credit Costs', path: '/admin/credit-settings', icon: Coins },
    { name: 'User Management', path: '/admin/users', icon: Users },
    { name: 'Content Management', path: '/admin/content', icon: FileText },
    { name: 'AI Tool Management', path: '/admin/tools', icon: Wand2 },
    { name: 'Analytics & Insights', path: '/admin/analytics', icon: BarChart3 },
    { name: 'Activity Audit Logs', path: '/admin/logs', icon: Activity },
    { name: 'System Settings', path: '/admin/settings', icon: Settings },
  ];

  // Helper to determine active route
  const isActive = (path: string) => location.pathname === path;

  // Current page title
  const currentRoute = navItems.find((item) => isActive(item.path));
  const pageTitle = currentRoute?.name || 'Admin Console';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative selection:bg-indigo-500 selection:text-white">
      {/* Background Ambience */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-purple-600/10 blur-[130px] rounded-full pointer-events-none -z-10" />
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-indigo-600/10 blur-[130px] rounded-full pointer-events-none -z-10" />

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-white/10 backdrop-blur-xl h-16 flex items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo Branding */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-rose-500/20">
              <Shield className="w-4 h-4" />
            </div>
            <div className="hidden sm:block">
              <span className="font-black text-sm tracking-tight text-white flex items-center gap-1.5">
                OmniGen <span className="text-rose-400">Admin</span>
              </span>
            </div>
          </div>

          {/* Breadcrumb separator */}
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 pl-4 border-l border-white/10">
            <span>Admin</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="font-semibold text-slate-200">{pageTitle}</span>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-3">
          <Badge variant="purple" size="sm" className="hidden sm:inline-flex uppercase font-bold tracking-wider">
            Super Admin
          </Badge>

          {/* Jump to Client Workspace */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/app')}
            leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
            className="hidden sm:inline-flex !text-xs !py-1.5"
          >
            User App View
          </Button>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-400" />}
          </button>

          {/* Profile Pill */}
          <div className="flex items-center gap-2 pl-2 border-l border-white/10">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-rose-500 to-indigo-500 flex items-center justify-center text-white font-black text-xs shadow-md">
              {(user?.name ? user.name[0] : 'A').toUpperCase()}
            </div>
            <div className="hidden lg:block text-left">
              <p className="text-xs font-bold text-white leading-tight truncate max-w-[120px]">
                {user?.name || 'Administrator'}
              </p>
              <p className="text-[10px] text-slate-400 truncate max-w-[120px]">{user?.email}</p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col justify-between border-r border-white/10 glass-panel sticky top-16 h-[calc(100vh-4rem)] z-30 transition-all duration-300 ${
            sidebarCollapsed ? 'w-20' : 'w-64'
          } p-3.5`}
        >
          <div className="space-y-6 overflow-y-auto pr-1">
            <div className="space-y-1">
              {!sidebarCollapsed && (
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500 px-3 mb-2">
                  System Administration
                </p>
              )}
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-rose-500/20 to-indigo-500/20 text-white border border-rose-500/30 shadow-md shadow-rose-500/10 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                    title={sidebarCollapsed ? item.name : undefined}
                  >
                    <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-rose-400' : 'text-slate-400'}`} />
                    {!sidebarCollapsed && <span className="truncate">{item.name}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>

          {/* Sidebar Footer */}
          <div className="pt-3 border-t border-white/10 space-y-1.5">
            <NavLink
              to="/app"
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              title={sidebarCollapsed ? 'Return to User App' : undefined}
            >
              <ArrowLeft className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              {!sidebarCollapsed && <span>User App Workspace</span>}
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all cursor-pointer"
              title={sidebarCollapsed ? 'Logout' : undefined}
            >
              <LogOut className="w-4 h-4 flex-shrink-0" />
              {!sidebarCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Slide-Out Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="fixed top-0 bottom-0 left-0 w-72 bg-slate-900 border-r border-white/10 p-5 flex flex-col justify-between shadow-2xl z-50 animate-fade-in">
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-indigo-600 flex items-center justify-center text-white">
                      <Shield className="w-4 h-4" />
                    </div>
                    <span className="font-black text-sm text-white">OmniGen Admin</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileSidebarOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                          active
                            ? 'bg-rose-500/20 text-white border border-rose-500/30'
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-rose-400' : 'text-slate-400'}`} />
                        <span>{item.name}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2">
                <NavLink
                  to="/app"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-indigo-400 hover:bg-white/5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to User Workspace</span>
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
