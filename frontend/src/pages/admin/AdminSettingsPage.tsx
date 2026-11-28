import React, { useEffect, useState } from 'react';
import {
  Settings,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Save,
  RefreshCw,
  Cpu,
  Coins,
  Gauge,
  CheckCircle2
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import { AdminSettings } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export const AdminSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form State
  const [geminiModel, setGeminiModel] = useState('gemini-1.5-pro');
  const [geminiFallbackModel, setGeminiFallbackModel] = useState('gemini-1.5-flash');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [starterCredits, setStarterCredits] = useState(50);
  const [maxDailyRequests, setMaxDailyRequests] = useState(100);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getSettings();
      setSettings(data);
      setGeminiModel(data.gemini_model);
      setGeminiFallbackModel(data.gemini_fallback_model);
      setMaintenanceMode(data.maintenance_mode);
      setStarterCredits(data.starter_credits);
      setMaxDailyRequests(data.max_daily_requests);
    } catch {
      toast.error('Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await adminApi.updateSettings({
        gemini_model: geminiModel,
        gemini_fallback_model: geminiFallbackModel,
        maintenance_mode: maintenanceMode,
        starter_credits: starterCredits,
        max_daily_requests: maxDailyRequests,
      });
      setSettings(updated);
      toast.success('System settings updated and saved to database!');
    } catch {
      toast.error('Failed to update system settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Spinner size="lg" />
        <p className="text-xs text-slate-400">Loading system configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-emerald-400" />
            System & Engine Configuration
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Configure Google Gemini primary models, operational quotas, new user credit allotment, and maintenance controls.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={fetchSettings}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Reset
        </Button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Gemini AI Engine Configuration */}
        <Card padding="lg" className="space-y-5">
          <div className="pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              Google Gemini AI Engine Configuration
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select the primary and failover model powering all 18 generation tools.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Primary Gemini Model
              </label>
              <select
                value={geminiModel}
                onChange={(e) => setGeminiModel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-purple-500/40 outline-none bg-slate-900 cursor-pointer"
              >
                <option value="gemini-1.5-pro">Gemini 1.5 Pro (High Reasoning & Depth)</option>
                <option value="gemini-1.5-flash">Gemini 1.5 Flash (Ultra Fast & Lightweight)</option>
                <option value="gemini-2.0-flash-exp">Gemini 2.0 Flash Experimental</option>
              </select>
              <p className="text-[10px] text-slate-500 mt-1">Recommended: Gemini 1.5 Pro for rich blog and marketing copy.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Fallback Model (Rate-Limits & Retries)
              </label>
              <select
                value={geminiFallbackModel}
                onChange={(e) => setGeminiFallbackModel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-purple-500/40 outline-none bg-slate-900 cursor-pointer"
              >
                <option value="gemini-1.5-flash">Gemini 1.5 Flash (High Throughput)</option>
                <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
              </select>
              <p className="text-[10px] text-slate-500 mt-1">Invoked during transient API throttling (HTTP 429).</p>
            </div>
          </div>

          {/* API Key Isolation Notice */}
          <div className="p-3.5 rounded-xl glass-card border border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-white">API Key Protection: Active</p>
                <p className="text-[11px] text-slate-400">
                  Google Gemini credentials are kept strictly isolated on the backend server (`backend/.env`).
                </p>
              </div>
            </div>
            <Badge variant="purple" size="sm" className="font-mono text-[10px]">
              {settings?.api_key_configured ? 'KEY CONFIGURED' : 'DEV MODE'}
            </Badge>
          </div>
        </Card>

        {/* User Quotas & Credit Limits */}
        <Card padding="lg" className="space-y-5">
          <div className="pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" />
              Credit & Quota Management
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Control starter credit grants and daily request throttling.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                New User Starter Credits
              </label>
              <input
                type="number"
                min="0"
                max="1000"
                value={starterCredits}
                onChange={(e) => setStarterCredits(parseInt(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-amber-500/40 outline-none"
              />
              <p className="text-[10px] text-slate-500 mt-1">Credits deposited into user balance upon registration.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Max Daily Generation Requests
              </label>
              <input
                type="number"
                min="10"
                max="5000"
                value={maxDailyRequests}
                onChange={(e) => setMaxDailyRequests(parseInt(e.target.value) || 100)}
                className="w-full px-3.5 py-2.5 rounded-xl glass-card text-xs text-white border border-white/10 focus:ring-2 focus:ring-amber-500/40 outline-none"
              />
              <p className="text-[10px] text-slate-500 mt-1">Per-user fair usage protection threshold.</p>
            </div>
          </div>
        </Card>

        {/* Maintenance Controls */}
        <Card padding="lg" className="space-y-4 border-rose-500/20 bg-rose-500/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Platform Maintenance Mode
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 max-w-xl">
                When enabled, non-admin generation requests are paused with a scheduled maintenance notice. Admins retain full access.
              </p>
            </div>

            {/* Maintenance Toggle */}
            <button
              type="button"
              onClick={() => setMaintenanceMode(!maintenanceMode)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                maintenanceMode ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  maintenanceMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </Card>

        {/* Save Bar */}
        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={saving}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Save Configuration Changes
          </Button>
        </div>
      </form>
    </div>
  );
};
