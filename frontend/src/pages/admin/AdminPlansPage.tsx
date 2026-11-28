import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  Coins,
  Calendar,
  Sparkles,
  RotateCcw,
  Tag,
  Percent,
  Layers,
  Check,
  X
} from 'lucide-react';
import { billingApi } from '../../api/billing';
import { SubscriptionPlan, ToolCreditCostItem } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export const AdminPlansPage: React.FC = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [tools, setTools] = useState<ToolCreditCostItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Form Modal States
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Plan Form Data
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [price, setPrice] = useState<number>(499);
  const [currency, setCurrency] = useState<string>('BDT');
  const [originalPrice, setOriginalPrice] = useState<number>(550);
  const [discountPercentage, setDiscountPercentage] = useState<number>(10);
  const [finalPrice, setFinalPrice] = useState<number>(499);
  const [creditAmount, setCreditAmount] = useState<number>(200);
  const [durationValue, setDurationValue] = useState<number>(30);
  const [durationUnit, setDurationUnit] = useState<'days' | 'months' | 'years'>('days');
  const [features, setFeatures] = useState<string>('all');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isPromotional, setIsPromotional] = useState<boolean>(false);

  const fetchPlansAndTools = async () => {
    try {
      setLoading(true);
      const [plansData, toolsData] = await Promise.all([
        billingApi.adminGetPlans(),
        billingApi.getToolsPricing(),
      ]);
      setPlans(plansData);
      setTools(toolsData);
    } catch {
      toast.error('Failed to load plans & tool registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlansAndTools();
  }, []);

  const openCreateModal = () => {
    setEditingPlan(null);
    setName('');
    setDescription('');
    setPrice(999);
    setCurrency('BDT');
    setOriginalPrice(1200);
    setDiscountPercentage(15);
    setFinalPrice(999);
    setCreditAmount(500);
    setDurationValue(30);
    setDurationUnit('days');
    setFeatures('all');
    setIsActive(true);
    setIsPromotional(false);
    setModalOpen(true);
  };

  const openEditModal = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setName(plan.name);
    setDescription(plan.description || '');
    setPrice(plan.price);
    setCurrency(plan.currency);
    setOriginalPrice(plan.original_price || plan.price);
    setDiscountPercentage(plan.discount_percentage || 0);
    setFinalPrice(plan.final_price || plan.price);
    setCreditAmount(plan.credit_amount);
    setDurationValue(plan.duration_value);
    setDurationUnit(plan.duration_unit);
    setFeatures(plan.features || 'all');
    setIsActive(plan.is_active);
    setIsPromotional(plan.is_promotional);
    setModalOpen(true);
  };

  const handlePriceChange = (val: number) => {
    setPrice(val);
    if (discountPercentage > 0) {
      setFinalPrice(Math.round(val * (1 - discountPercentage / 100)));
    } else {
      setFinalPrice(val);
    }
  };

  const handleDiscountChange = (val: number) => {
    setDiscountPercentage(val);
    if (val > 0) {
      setFinalPrice(Math.round(price * (1 - val / 100)));
    } else {
      setFinalPrice(price);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Plan name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        currency: currency.toUpperCase(),
        original_price: Number(originalPrice || price),
        discount_percentage: Number(discountPercentage),
        final_price: Number(finalPrice || price),
        credit_amount: Number(creditAmount),
        duration_value: Number(durationValue),
        duration_unit: durationUnit,
        features: features.trim(),
        is_active: isActive,
        is_promotional: isPromotional,
      };

      if (editingPlan) {
        await billingApi.adminUpdatePlan(editingPlan.id, payload);
        toast.success(`Plan '${name}' updated successfully!`);
      } else {
        await billingApi.adminCreatePlan(payload);
        toast.success(`Plan '${name}' created successfully!`);
      }

      setModalOpen(false);
      fetchPlansAndTools();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to save plan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePlan = async (id: number) => {
    try {
      await billingApi.adminDeletePlan(id);
      toast.success('Plan deleted successfully');
      setDeleteConfirmId(null);
      fetchPlansAndTools();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to delete plan');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" /> Plan Architect
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Subscription Plans Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Create unlimited customized subscription packages with custom pricing, discounts, duration, credits, and feature restrictions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="md" onClick={openCreateModal} leftIcon={<Plus className="w-4 h-4" />}>
            Create New Plan
          </Button>
          <Button variant="secondary" size="md" onClick={fetchPlansAndTools} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Plans Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Spinner size="lg" />
          <p className="text-xs text-slate-400">Loading subscription plans...</p>
        </div>
      ) : plans.length === 0 ? (
        <Card className="py-16 text-center text-slate-400 text-xs">
          <CreditCard className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p>No subscription plans found. Click "Create New Plan" to get started.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((p) => (
            <Card
              key={p.id}
              padding="lg"
              className={`flex flex-col justify-between relative ${
                !p.is_active ? 'opacity-60 border-dashed' : ''
              } ${p.is_promotional ? 'border-indigo-500/50 bg-indigo-500/5' : ''}`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="text-lg font-black text-white">{p.name}</h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <Badge variant={p.is_active ? 'emerald' : 'slate'} size="sm">
                        {p.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                      {p.is_promotional && (
                        <Badge variant="purple" size="sm">
                          Promotional
                        </Badge>
                      )}
                      {p.discount_percentage > 0 && (
                        <Badge variant="amber" size="sm">
                          {p.discount_percentage}% OFF
                        </Badge>
                      )}
                    </div>
                  </div>

                  <span className="text-xl font-black text-white font-mono">
                    {p.currency === 'BDT' ? '৳' : '$'}{p.final_price.toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-slate-400 min-h-[32px] mt-2 leading-relaxed">
                  {p.description || 'No description provided.'}
                </p>

                {/* Specs Box */}
                <div className="my-4 p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-amber-400" /> Generation Credits:
                    </span>
                    <strong className="text-white">{p.credit_amount.toLocaleString()}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Duration:
                    </span>
                    <strong className="text-white">{p.duration_value} {p.duration_unit}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-purple-400" /> AI Tools Access:
                    </span>
                    <strong className="text-indigo-400">
                      {p.features === 'all' ? 'All 18 Tools' : `${p.features.split(',').length} Tools`}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => openEditModal(p)}
                  leftIcon={<Edit className="w-3.5 h-3.5" />}
                >
                  Edit Plan
                </Button>

                {deleteConfirmId === p.id ? (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDeletePlan(p.id)}
                    >
                      Confirm
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteConfirmId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="!text-slate-400 hover:!text-rose-400"
                    onClick={() => setDeleteConfirmId(p.id)}
                    title="Delete Plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* =====================================================================
          CREATE / EDIT PLAN MODAL
          ===================================================================== */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl glass-card border border-white/15 p-6 sm:p-7 shadow-2xl my-6">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <XCircle className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-black text-white mb-1">
              {editingPlan ? `Edit Subscription Plan: ${editingPlan.name}` : 'Create New Subscription Plan'}
            </h2>
            <p className="text-xs text-slate-400 mb-5">
              Specify custom pricing, credit allowances, durations, and allowed AI tools.
            </p>

            <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Plan Name"
                  placeholder="e.g. Starter, Pro Agency, Ramadan Special"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase text-slate-300">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-xs glass-input"
                  >
                    <option value="BDT">BDT (৳ Bangladeshi Taka)</option>
                    <option value="USD">USD ($ US Dollar)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase text-slate-300">Description</label>
                <textarea
                  rows={2}
                  className="w-full rounded-xl p-3 text-xs glass-input"
                  placeholder="Plan summary and marketing highlights..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* Pricing Grid */}
              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Base Price"
                  type="number"
                  value={price}
                  onChange={(e) => handlePriceChange(Number(e.target.value))}
                  required
                />
                <Input
                  label="Discount %"
                  type="number"
                  value={discountPercentage}
                  onChange={(e) => handleDiscountChange(Number(e.target.value))}
                />
                <Input
                  label="Final Selling Price"
                  type="number"
                  value={finalPrice}
                  onChange={(e) => setFinalPrice(Number(e.target.value))}
                  required
                />
              </div>

              {/* Credits & Duration */}
              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Credits Allocated"
                  type="number"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(Number(e.target.value))}
                  required
                />
                <Input
                  label="Duration Value"
                  type="number"
                  value={durationValue}
                  onChange={(e) => setDurationValue(Number(e.target.value))}
                  required
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase text-slate-300">Duration Unit</label>
                  <select
                    value={durationUnit}
                    onChange={(e) => setDurationUnit(e.target.value as any)}
                    className="w-full rounded-xl px-3 py-2 text-xs glass-input"
                  >
                    <option value="days">Days</option>
                    <option value="months">Months (30d per unit)</option>
                    <option value="years">Years (365d per unit)</option>
                  </select>
                </div>
              </div>

              {/* Tool Access Restrictions */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase text-slate-300">
                    Allowed AI Tools
                  </label>
                  <button
                    type="button"
                    onClick={() => setFeatures(features === 'all' ? tools.slice(0, 5).map(t => t.slug).join(',') : 'all')}
                    className="text-[11px] text-indigo-400 hover:underline cursor-pointer"
                  >
                    {features === 'all' ? 'Switch to selective tools' : 'Allow All 18 Tools'}
                  </button>
                </div>
                <Input
                  placeholder="e.g. 'all' or comma-separated slugs: 'blog-generator,email-generator,caption-generator'"
                  value={features}
                  onChange={(e) => setFeatures(e.target.value)}
                />
                <p className="text-[10px] text-slate-500">
                  Tip: Type 'all' for unrestricted access, or list allowed tool slugs.
                </p>
              </div>

              {/* Status Toggles */}
              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-semibold">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-0"
                  />
                  <span>Active (Visible to users)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-semibold">
                  <input
                    type="checkbox"
                    checked={isPromotional}
                    onChange={(e) => setIsPromotional(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-0"
                  />
                  <span>Promotional / Featured Plan</span>
                </label>
              </div>

              <div className="pt-4 flex items-center gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="flex-1"
                  isLoading={isSubmitting}
                >
                  {editingPlan ? 'Save Changes' : 'Create Plan'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
