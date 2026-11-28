import React, { useState, useEffect } from 'react';
import {
  Coins,
  Sparkles,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Zap,
  Layers
} from 'lucide-react';
import { billingApi } from '../../api/billing';
import { ToolCreditCostItem } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export const AdminCreditSettingsPage: React.FC = () => {
  const [tools, setTools] = useState<ToolCreditCostItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingSlug, setSavingSlug] = useState<string | null>(null);

  // Editable costs local state: { [slug]: number }
  const [costDrafts, setCostDrafts] = useState<Record<string, number>>({});
  const [activeDrafts, setActiveDrafts] = useState<Record<string, boolean>>({});

  const fetchToolCosts = async () => {
    try {
      setLoading(true);
      const data = await billingApi.adminGetToolCosts();
      setTools(data);
      const initialCosts: Record<string, number> = {};
      const initialActives: Record<string, boolean> = {};
      data.forEach((t) => {
        initialCosts[t.slug] = t.credit_cost;
        initialActives[t.slug] = t.is_active;
      });
      setCostDrafts(initialCosts);
      setActiveDrafts(initialActives);
    } catch {
      toast.error('Failed to load tool credit costs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchToolCosts();
  }, []);

  const handleCostChange = (slug: string, val: number) => {
    setCostDrafts((prev) => ({ ...prev, [slug]: Math.max(0, val) }));
  };

  const handleActiveToggle = (slug: string) => {
    setActiveDrafts((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  const handleSaveTool = async (tool: ToolCreditCostItem) => {
    setSavingSlug(tool.slug);
    try {
      const newCost = costDrafts[tool.slug] ?? tool.credit_cost;
      const newActive = activeDrafts[tool.slug] ?? tool.is_active;
      await billingApi.adminUpdateToolCost(tool.slug, newCost, newActive);
      toast.success(`'${tool.name}' updated: ${newCost} Credits (Active: ${newActive ? 'Yes' : 'No'})`);
      fetchToolCosts();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update credit cost');
    } finally {
      setSavingSlug(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-400" /> Credit Engine & Tool Pricing
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            AI Feature Credit Costs (Option B)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Configure dynamic credit deduction costs per AI tool. Credits are deducted only upon successful completion. Admin accounts always bypass credit deductions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="md" onClick={fetchToolCosts} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            Reset Values
          </Button>
        </div>
      </div>

      {/* Tools Pricing Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Spinner size="lg" />
          <p className="text-xs text-slate-400">Loading AI tool pricing matrix...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tools.map((t) => {
            const currentCost = costDrafts[t.slug] ?? t.credit_cost;
            const currentActive = activeDrafts[t.slug] ?? t.is_active;
            const hasChanged = currentCost !== t.credit_cost || currentActive !== t.is_active;

            return (
              <Card
                key={t.id}
                padding="md"
                className={`flex flex-col justify-between transition-all ${
                  hasChanged ? 'border-amber-500/50 bg-amber-500/5' : ''
                } ${!currentActive ? 'opacity-60' : ''}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{t.name}</h3>
                      <span className="text-[10px] text-slate-400 font-mono uppercase">{t.category}</span>
                    </div>
                    <Badge variant={currentActive ? 'emerald' : 'slate'} size="sm">
                      {currentActive ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>

                  <div className="my-4 p-3 rounded-2xl bg-slate-900/80 border border-white/5 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-slate-300 font-semibold flex items-center gap-1.5">
                        <Coins className="w-4 h-4 text-amber-400" /> Credit Cost:
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={currentCost}
                          onChange={(e) => handleCostChange(t.slug, Number(e.target.value))}
                          className="w-16 px-2.5 py-1 text-center font-bold text-sm rounded-xl glass-input font-mono"
                        />
                        <span className="text-[11px] text-slate-400">Credits</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      <span className="text-[11px] text-slate-400">Availability:</span>
                      <button
                        type="button"
                        onClick={() => handleActiveToggle(t.slug)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                          currentActive
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {currentActive ? 'Active (Allowed)' : 'Inactive (Disabled)'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">
                    {currentCost === 0 ? 'Free Tool' : `${currentCost} credits / execution`}
                  </span>
                  <Button
                    variant={hasChanged ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => handleSaveTool(t)}
                    isLoading={savingSlug === t.slug}
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                  >
                    Save
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
