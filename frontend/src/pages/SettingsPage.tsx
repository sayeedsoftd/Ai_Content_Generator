import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  Shield,
  Key,
  Lock,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  Sun,
  Moon,
  Globe,
  Wand2,
  AlertTriangle,
  Trash2,
  LogOut,
  Check,
  CheckCircle2,
  XCircle,
  Sparkles,
  Coins,
  Camera,
  Layers,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { authApi } from '../api/auth';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Badge } from '../components/common/Badge';
import toast from 'react-hot-toast';

// Curated avatar presets
const AVATAR_PRESETS = [
  { id: 'bot-1', label: 'Bot Neon', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Felix' },
  { id: 'bot-2', label: 'Bot Cyber', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Luna' },
  { id: 'bot-3', label: 'Bot Spark', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Max' },
  { id: 'ava-1', label: 'Alex', url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex' },
  { id: 'ava-2', label: 'Sarah', url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah' },
  { id: 'ava-3', label: 'Jordan', url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan' },
  { id: 'id-1', label: 'Matrix', url: 'https://api.dicebear.com/7.x/identicon/svg?seed=Omni1' },
  { id: 'id-2', label: 'Quantum', url: 'https://api.dicebear.com/7.x/identicon/svg?seed=Omni2' },
];

const TONE_OPTIONS = [
  'Professional',
  'Casual',
  'Persuasive',
  'Friendly',
  'Academic',
  'Creative',
  'Urgent',
  'Storyteller',
  'Humorous',
];

export const SettingsPage: React.FC = () => {
  const { user, updateUserProfile, logout } = useAuth();
  const { theme, isDark, setTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Active section tab
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'security' | 'danger'>('profile');

  // --- Profile State ---
  const [name, setName] = useState(user?.name || '');
  const [profileImage, setProfileImage] = useState(user?.profile_image || '');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // --- Preferences State ---
  const [defaultLanguage, setDefaultLanguage] = useState(user?.default_language || 'English');
  const [defaultTone, setDefaultTone] = useState(user?.default_tone || 'Professional');
  const [themePreference, setThemePreference] = useState<'dark' | 'light'>(
    (user?.theme_preference as 'dark' | 'light') || theme
  );
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);

  // --- Password Change State ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // --- Danger Zone State ---
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Synchronize state when user changes
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setProfileImage(user.profile_image || '');
      setDefaultLanguage(user.default_language || 'English');
      setDefaultTone(user.default_tone || 'Professional');
      if (user.theme_preference === 'light' || user.theme_preference === 'dark') {
        setThemePreference(user.theme_preference);
      }
    }
  }, [user]);

  // Handle Profile Update
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Display name cannot be empty.');
      return;
    }

    setIsSavingProfile(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        profile_image: profileImage.trim() || undefined,
      });
      toast.success('Profile updated successfully!');
    } catch {
      // Error handled in context
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Preferences Update
  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPreferences(true);
    try {
      await updateUserProfile({
        default_language: defaultLanguage,
        default_tone: defaultTone,
        theme_preference: themePreference,
      });
      // Apply theme locally
      setTheme(themePreference);
      toast.success('Workspace preferences saved to your account!');
    } catch {
      // Error handled in context
    } finally {
      setIsSavingPreferences(false);
    }
  };

  // Quick theme switch helper that also syncs state
  const handleThemeSwitch = (selectedTheme: 'dark' | 'light') => {
    setThemePreference(selectedTheme);
    setTheme(selectedTheme);
  };

  // Password Strength Calculation
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, label: 'Too short', color: 'bg-slate-300 dark:bg-slate-700' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 1) return { score: 25, label: 'Weak', color: 'bg-rose-500' };
    if (score === 2) return { score: 50, label: 'Fair', color: 'bg-amber-500' };
    if (score === 3) return { score: 75, label: 'Good', color: 'bg-blue-500' };
    return { score: 100, label: 'Strong', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  // Handle Password Change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });

      if (res.access_token) {
        localStorage.setItem('omni_token', res.access_token);
      }

      toast.success(res.message || 'Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      const msg = error.response?.data?.detail || 'Failed to update password.';
      toast.error(msg);
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Handle Logout All Sessions
  const handleLogoutAllSessions = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to log out from all devices? This will invalidate all active sessions immediately.'
    );
    if (!confirmed) return;

    setIsLoggingOutAll(true);
    try {
      await authApi.logoutAll();
      toast.success('All active sessions have been invalidated.');
      await logout();
      navigate('/login');
    } catch (error: any) {
      const msg = error.response?.data?.detail || 'Failed to invalidate sessions.';
      toast.error(msg);
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  // Handle Delete Account
  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      toast.error("Please type 'DELETE' to confirm account termination.");
      return;
    }

    setIsDeletingAccount(true);
    try {
      await authApi.deleteAccount({
        confirm_text: deleteConfirmText.trim().toUpperCase(),
        password: deletePassword || undefined,
      });
      toast.success('Your account has been deleted permanently.');
      localStorage.removeItem('omni_token');
      window.location.href = '/register';
    } catch (error: any) {
      const msg = error.response?.data?.detail || 'Failed to delete account. Please verify your password.';
      toast.error(msg);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const displayName = user?.name || user?.email?.split('@')[0] || 'User';
  const initialLetter = displayName[0].toUpperCase();

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-16">
      {/* Page Title & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/50 dark:border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
              Account Control Center
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Settings & User Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your personal profile, default AI generation behaviors, security keys, and sessions.
          </p>
        </div>

        {/* Plan & Credits Quick Badge */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl glass-card flex items-center gap-3 border border-indigo-500/20">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Coins className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Credits Available</p>
              <p className="text-sm font-black text-slate-900 dark:text-white">{user?.credits ?? 0} Credits</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl glass-card border border-slate-200/60 dark:border-white/10 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/5'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          <span>Profile & Avatar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('preferences')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'preferences'
              ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/5'
          }`}
        >
          <Wand2 className="w-4 h-4" />
          <span>AI & Workspace</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'security'
              ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/5'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Security & Password</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('danger')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'danger'
              ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
              : 'text-rose-500/80 hover:text-rose-600 hover:bg-rose-500/10'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Danger Zone</span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: PROFILE & AVATAR */}
      {/* ==================================================================== */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <Card padding="lg">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/50 dark:border-white/10 mb-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-indigo-500" />
                  Personal Profile & Identity
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Your identity across generated reports, exports, and collaborator views.
                </p>
              </div>
              <Badge variant="purple" size="sm" className="uppercase font-bold">
                {user?.tier || 'Free'} Member
              </Badge>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-6">
              {/* Avatar Live Preview & Preset Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">
                  Profile Avatar
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-2xl glass-card border border-slate-200/50 dark:border-white/10">
                  {/* Avatar Preview */}
                  <div className="relative group">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden ring-4 ring-indigo-500/30 shadow-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-black">
                      {profileImage ? (
                        <img
                          src={profileImage}
                          alt={displayName}
                          className="w-full h-full object-cover"
                          onError={() => {
                            toast.error('Unable to render image from URL. Reverted to initials.');
                            setProfileImage('');
                          }}
                        />
                      ) : (
                        <span>{initialLetter}</span>
                      )}
                    </div>
                    {profileImage && (
                      <button
                        type="button"
                        onClick={() => setProfileImage('')}
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center text-xs shadow-md hover:bg-rose-600 cursor-pointer"
                        title="Remove avatar"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  {/* Preset Avatars */}
                  <div className="flex-1 space-y-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                      Choose from preset personas:
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {AVATAR_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setProfileImage(preset.url)}
                          className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                            profileImage === preset.url
                              ? 'border-indigo-500 scale-110 shadow-md ring-2 ring-indigo-500/30'
                              : 'border-transparent hover:border-slate-300 dark:hover:border-white/30 opacity-70 hover:opacity-100'
                          }`}
                          title={preset.label}
                        >
                          <img src={preset.url} alt={preset.label} className="w-full h-full object-cover bg-slate-800" />
                        </button>
                      ))}
                    </div>

                    {/* Custom URL Input Toggle */}
                    <div className="pt-2 flex items-center gap-2">
                      <Input
                        placeholder="Or enter custom image URL (https://...)"
                        value={customImageUrl}
                        onChange={(e) => setCustomImageUrl(e.target.value)}
                        className="!text-xs"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          if (customImageUrl.trim().startsWith('http')) {
                            setProfileImage(customImageUrl.trim());
                            setCustomImageUrl('');
                            toast.success('Custom avatar URL preview loaded!');
                          } else {
                            toast.error('Please enter a valid HTTP/HTTPS image URL.');
                          }
                        }}
                      >
                        Use
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Name & Email Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Display Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  helperText="Visible in exported PDFs, title headers, and UI."
                />

                <Input
                  label="Email Address"
                  value={user?.email || ''}
                  disabled
                  helperText="Primary email account is linked to your authentication."
                />
              </div>

              {/* Account Meta Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-xl glass-card text-xs">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">User Role</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 capitalize">{user?.role || 'User'}</span>
                </div>
                <div className="p-3 rounded-xl glass-card text-xs">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Member Since</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}
                  </span>
                </div>
                <div className="p-3 rounded-xl glass-card text-xs col-span-2 sm:col-span-1">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Generation Credits</span>
                  <span className="font-bold text-indigo-500 dark:text-indigo-400">{user?.credits ?? 0} Credits</span>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-200/50 dark:border-white/10">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSavingProfile}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: AI & WORKSPACE PREFERENCES */}
      {/* ==================================================================== */}
      {activeTab === 'preferences' && (
        <div className="space-y-6">
          <Card padding="lg">
            <div className="pb-4 border-b border-slate-200/50 dark:border-white/10 mb-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-purple-500" />
                Default AI Generation Preferences
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Set baseline language, tone, and theme defaults that pre-populate all OmniGen generators.
              </p>
            </div>

            <form onSubmit={handleSavePreferences} className="space-y-6">
              {/* Default Language Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Default Generation Language
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setDefaultLanguage('English')}
                    className={`p-4 rounded-2xl flex items-start gap-3 border transition-all cursor-pointer ${
                      defaultLanguage === 'English'
                        ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                        : 'glass-card border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <Globe className="w-5 h-5 text-indigo-400 mt-0.5 flex-shrink-0" />
                    <div className="text-left">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">English (Global)</p>
                        {defaultLanguage === 'English' && <Check className="w-4 h-4 text-indigo-400" />}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        High-converting international English copy optimized for SEO & clarity.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDefaultLanguage('Bangla')}
                    className={`p-4 rounded-2xl flex items-start gap-3 border transition-all cursor-pointer ${
                      defaultLanguage === 'Bangla'
                        ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                        : 'glass-card border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <Globe className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div className="text-left">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">Bangla (বাংলা)</p>
                        {defaultLanguage === 'Bangla' && <Check className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Native, culturally-fluent Bengali writing with natural grammar and flow.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Default AI Tone Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Default AI Voice & Tone
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  The initial tone applied to newly opened Blog, Email, Caption, and Marketing tools.
                </p>
                <div className="flex flex-wrap gap-2">
                  {TONE_OPTIONS.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setDefaultTone(tone)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        defaultTone === tone
                          ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/20 ring-2 ring-indigo-400/30'
                          : 'glass-card text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200/50 dark:border-white/10'
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>

              {/* Display Theme Selector */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Interface Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => handleThemeSwitch('dark')}
                    className={`p-4 rounded-2xl flex items-center gap-3 border transition-all cursor-pointer ${
                      themePreference === 'dark'
                        ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                        : 'glass-card border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shadow-md">
                      <Moon className="w-5 h-5" />
                    </div>
                    <div className="text-left flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">Dark Aesthetic</p>
                        {themePreference === 'dark' && <Check className="w-4 h-4 text-indigo-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400">Deep obsidian glass with vibrant neon accents</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleThemeSwitch('light')}
                    className={`p-4 rounded-2xl flex items-center gap-3 border transition-all cursor-pointer ${
                      themePreference === 'light'
                        ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                        : 'glass-card border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-center text-amber-500 shadow-md">
                      <Sun className="w-5 h-5" />
                    </div>
                    <div className="text-left flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">Light Mode</p>
                        {themePreference === 'light' && <Check className="w-4 h-4 text-indigo-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400">Clean, crisp frosted glass with bright contrast</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-200/50 dark:border-white/10">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSavingPreferences}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save Workspace Preferences
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: SECURITY & PASSWORD */}
      {/* ==================================================================== */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <Card padding="lg">
            <div className="pb-4 border-b border-slate-200/50 dark:border-white/10 mb-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-500" />
                Change Password & Session Security
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ensure your account stays protected by using a strong, unique password.
              </p>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-5 max-w-xl">
              {/* Current Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPwd ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd(!showNewPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {newPassword && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Password strength:</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">{strength.label}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full ${strength.color} transition-all duration-300`}
                        style={{ width: `${strength.score}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type new password"
                  className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 focus:ring-2 focus:ring-indigo-500/40 outline-none"
                  required
                />
                {confirmPassword && (
                  <p className="mt-1.5 text-[11px] flex items-center gap-1">
                    {passwordsMatch ? (
                      <span className="text-emerald-500 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Passwords match
                      </span>
                    ) : (
                      <span className="text-rose-500 flex items-center gap-1 font-semibold">
                        <XCircle className="w-3.5 h-3.5" /> Passwords do not match
                      </span>
                    )}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isChangingPassword}
                  disabled={!passwordsMatch || newPassword.length < 6}
                  leftIcon={<Key className="w-4 h-4" />}
                >
                  Update Account Password
                </Button>
              </div>
            </form>
          </Card>

          {/* Security Features Overview Card */}
          <Card padding="md">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Protected Architecture Standards
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl glass-card">
                <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Bcrypt Hashing</span>
                <p className="text-[11px] text-slate-400">Salted password hashing protects credentials at rest.</p>
              </div>
              <div className="p-3 rounded-xl glass-card">
                <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Session Invalidation</span>
                <p className="text-[11px] text-slate-400">Changing passwords revokes all prior session tokens.</p>
              </div>
              <div className="p-3 rounded-xl glass-card">
                <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Backend Isolation</span>
                <p className="text-[11px] text-slate-400">Gemini AI API keys are never exposed in client code.</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: DANGER ZONE & SESSION REVOCATION */}
      {/* ==================================================================== */}
      {activeTab === 'danger' && (
        <div className="space-y-6">
          {/* Logout from all sessions */}
          <Card padding="lg" className="border-amber-500/20 bg-amber-500/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <LogOut className="w-4 h-4 text-amber-500" />
                  Logout from All Sessions
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
                  Revoke authentication across all browsers, mobile devices, and active tabs. You will need to sign in
                  again on this device.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={handleLogoutAllSessions}
                isLoading={isLoggingOutAll}
                className="!text-amber-500 !border-amber-500/30 hover:!bg-amber-500/10 whitespace-nowrap"
              >
                Logout All Devices
              </Button>
            </div>
          </Card>

          {/* Delete Account */}
          <Card padding="lg" className="border-rose-500/30 bg-rose-500/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-rose-500 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                  Permanently Delete Account
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
                  Once deleted, your profile, credit balance, saved generated contents, and favorites are permanently
                  purged from our database. This action cannot be reversed.
                </p>
              </div>
              <Button
                type="button"
                variant="danger"
                size="md"
                onClick={() => setShowDeleteModal(true)}
                leftIcon={<Trash2 className="w-4 h-4" />}
                className="whitespace-nowrap"
              >
                Delete Account
              </Button>
            </div>
          </Card>

          {/* Delete Account Confirmation Modal */}
          {showDeleteModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
              <div className="relative w-full max-w-md p-6 rounded-2xl glass-panel border border-rose-500/30 shadow-2xl space-y-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>

                <div className="text-center space-y-1.5">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">Delete Account Confirmation</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    This will permanently destroy your user account and all generated copies in MySQL.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Type <span className="font-bold text-rose-400">DELETE</span> to confirm:
                    </label>
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder="DELETE"
                      className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-slate-900 dark:text-white border border-rose-500/30 focus:ring-2 focus:ring-rose-500/50 outline-none uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Confirm Account Password:
                    </label>
                    <input
                      type="password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder="Your current password"
                      className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-slate-900 dark:text-white border border-slate-700 focus:ring-2 focus:ring-rose-500/50 outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    onClick={() => {
                      setShowDeleteModal(false);
                      setDeleteConfirmText('');
                      setDeletePassword('');
                    }}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="md"
                    onClick={handleDeleteAccount}
                    isLoading={isDeletingAccount}
                    disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                    className="flex-1"
                  >
                    Confirm Delete
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
