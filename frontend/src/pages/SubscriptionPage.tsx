import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  Building,
  Smartphone,
  Copy,
  Check,
  Upload,
  AlertCircle,
  ShieldCheck,
  ChevronRight,
  TrendingUp,
  Coins,
  History,
  FileText,
  Calendar,
  AlertTriangle,
  RotateCcw,
  Lock
} from 'lucide-react';
import { billingApi } from '../api/billing';
import { SubscriptionPlan, PaymentMethod, PaymentRequest, UserSubscription, CreditTransaction } from '../types';
import { useAuth } from '../hooks/useAuth';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Input } from '../components/common/Input';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

export const SubscriptionPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Navigation tab: 'plans' | 'history' | 'credits'
  const [activeTab, setActiveTab] = useState<'plans' | 'history' | 'credits'>('plans');

  // Data states
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [mySubscription, setMySubscription] = useState<UserSubscription | null>(null);
  const [myPayments, setMyPayments] = useState<PaymentRequest[]>([]);
  const [myCreditHistory, setMyCreditHistory] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Selected plan for checkout
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);

  // Checkout modal / form state
  const [checkoutModalOpen, setCheckoutModalOpen] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [senderAccount, setSenderAccount] = useState<string>('');
  const [transactionId, setTransactionId] = useState<string>('');
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState<string>('');
  const [paymentProof, setPaymentProof] = useState<string>('');
  const [additionalNote, setAdditionalNote] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const loadData = async () => {
    try {
      setLoading(true);
      const [plansData, methodsData, subData, paymentsData, creditsData] = await Promise.all([
        billingApi.getPlans().catch(() => []),
        billingApi.getPaymentMethods().catch(() => []),
        billingApi.getMySubscription().catch(() => null),
        billingApi.getMyPayments().catch(() => []),
        billingApi.getMyCreditHistory().catch(() => []),
      ]);

      setPlans(plansData);
      setPaymentMethods(methodsData);
      setMySubscription(subData);
      setMyPayments(paymentsData);
      setMyCreditHistory(creditsData);

      // Check query params for plan selection (e.g. ?plan=2)
      const params = new URLSearchParams(location.search);
      const planParam = params.get('plan');
      if (planParam && plansData.length > 0) {
        const found = plansData.find((p) => p.id === Number(planParam));
        if (found) {
          openCheckout(found, methodsData[0]);
        }
      }
    } catch (err) {
      toast.error('Failed to load subscription & billing details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCheckout = (plan: SubscriptionPlan, defaultMethod?: PaymentMethod) => {
    setSelectedPlan(plan);
    const planPrice = Number(plan.final_price ?? plan.price ?? 0);
    setAmountPaid(planPrice);
    const method = defaultMethod || paymentMethods[0] || null;
    setSelectedMethod(method);
    setFullName(user?.name || user?.full_name || '');
    setEmail(user?.email || '');
    setSenderAccount('');
    setTransactionId('');
    setPaymentProof('');
    setAdditionalNote('');
    setFormErrors({});

    // Default payment date to current local timestamp
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setPaymentDate(nowStr);
    setCheckoutModalOpen(true);
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success('Account number copied to clipboard!');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG, JPEG)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be under 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPaymentProof(reader.result as string);
      toast.success('Screenshot proof attached successfully!');
    };
    reader.readAsDataURL(file);
  };

  const validateCheckoutForm = () => {
    const errors: Record<string, string> = {};
    if (!fullName.trim()) errors.fullName = 'Full Name is required';
    if (!email.trim()) errors.email = 'Email address is required';
    if (!senderAccount.trim()) errors.senderAccount = 'Sender account / mobile number is required';
    if (!transactionId.trim()) errors.transactionId = 'Transaction ID is required';
    if (!paymentDate.trim()) errors.paymentDate = 'Payment date is required';
    if (!selectedMethod) errors.method = 'Please select a payment method';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCheckoutForm() || !selectedPlan || !selectedMethod) return;

    setIsSubmitting(true);
    const verifiedPlanPrice = Number(selectedPlan.final_price ?? selectedPlan.price ?? 0);
    try {
      await billingApi.submitPayment({
        plan_id: selectedPlan.id,
        payment_method_id: selectedMethod.id,
        full_name: fullName.trim(),
        email: email.trim(),
        sender_account: senderAccount.trim(),
        transaction_id: transactionId.trim().toUpperCase(),
        amount_paid: verifiedPlanPrice,
        currency: selectedPlan.currency || 'BDT',
        payment_date: paymentDate,
        payment_proof: paymentProof || undefined,
        additional_note: additionalNote.trim() || undefined,
      });

      toast.success('Payment submitted successfully! Admin will verify and activate your plan shortly.');
      setCheckoutModalOpen(false);
      setActiveTab('history');
      await loadData();
      await refreshUser();
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Failed to submit payment verification';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Spinner size="lg" />
        <p className="text-xs text-slate-400">Loading subscription plans & payment options...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pt-4 sm:pt-6 pb-20 max-w-7xl mx-auto">
      {/* 1. Header & Current Plan Summary Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" /> Subscription & Credit Studio
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Flexible Plans & Transparent Manual Payments
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Upgrade your generation capacity with bKash, Nagad, Rocket, or direct Bank Transfer. Subscription stacking ensures zero lost days.
          </p>
        </div>

        {/* Current Active Plan Status Pill */}
        <div className="flex items-center gap-3 p-3.5 rounded-2xl glass-card border border-indigo-500/20 bg-indigo-500/5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase text-slate-400">Active Status</span>
              {mySubscription?.is_active ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  {mySubscription.remaining_days} Days Left
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/10 text-slate-400 border border-slate-500/30">
                  Free Tier
                </span>
              )}
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {mySubscription?.plan_name || 'Free Trial Plan'}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
        <button
          onClick={() => setActiveTab('plans')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'plans'
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Subscription Plans</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
            activeTab === 'history'
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Payment History</span>
          {myPayments.some((p) => p.status === 'pending') && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('credits')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'credits'
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Coins className="w-4 h-4 text-amber-400" />
          <span>Credit Ledger</span>
        </button>
      </div>

      {/* =====================================================================
          TAB 1: SUBSCRIPTION PLANS CARDS
          ===================================================================== */}
      {activeTab === 'plans' && (
        <div className="space-y-8 animate-in fade-in duration-200">
          {/* Plan Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((p) => {
              const isPopular = p.is_promotional;
              return (
                <div
                  key={p.id}
                  className={`relative rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 ${
                    isPopular
                      ? 'glass-card border-2 border-indigo-500/50 shadow-2xl shadow-indigo-500/20 bg-gradient-to-b from-indigo-950/40 via-slate-900/60 to-slate-950/60 -translate-y-1'
                      : 'glass-card border border-white/10 hover:border-indigo-500/30'
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-pink-500 text-white font-extrabold text-[10px] uppercase tracking-wider shadow-md">
                      Most Popular &bull; {p.discount_percentage}% OFF
                    </div>
                  )}

                  <div>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xl font-black text-slate-900 dark:text-white">{p.name}</h3>
                      {p.discount_percentage > 0 && !isPopular && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {p.discount_percentage}% Savings
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 min-h-[36px] leading-relaxed mb-5">
                      {p.description || 'Intelligent AI generation quota tailored for creators.'}
                    </p>

                    {/* Price & Currency */}
                    <div className="mb-6 pb-6 border-b border-white/10">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                          {p.currency === 'BDT' ? '৳' : '$'}{p.final_price.toLocaleString()}
                        </span>
                        <span className="text-xs text-slate-400 font-semibold">
                          / {p.duration_value} {p.duration_unit}
                        </span>
                      </div>
                      {p.original_price > p.final_price && (
                        <p className="text-xs text-slate-500 line-through mt-0.5">
                          Regular: {p.currency === 'BDT' ? '৳' : '$'}{p.original_price.toLocaleString()}
                        </p>
                      )}
                    </div>

                    {/* Key Attributes */}
                    <ul className="space-y-3 text-xs text-slate-300 mb-8">
                      <li className="flex items-center gap-2.5">
                        <Coins className="w-4 h-4 text-amber-400 flex-shrink-0" />
                        <span className="font-bold text-white">{p.credit_amount.toLocaleString()} Generation Credits</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                        <span>Valid for {p.duration_value} {p.duration_unit} (Stacks with active duration)</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        <span>
                          {p.features === 'all'
                            ? 'All 18 Advanced AI Tools Included'
                            : `Core Tools (${p.features.split(',').length} tools unlocked)`}
                        </span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                        <span>Unlimited Bangla & English Output</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Clock className="w-4 h-4 text-purple-400 flex-shrink-0" />
                        <span>Instant Manual Verification Support</span>
                      </li>
                    </ul>
                  </div>

                  <Button
                    variant={isPopular ? 'primary' : 'secondary'}
                    size="lg"
                    className="w-full"
                    onClick={() => openCheckout(p)}
                    rightIcon={<ChevronRight className="w-4 h-4" />}
                  >
                    Select Plan & Pay
                  </Button>
                </div>
              );
            })}
          </div>

          {/* Stacking Guarantee Box */}
          <div className="p-5 rounded-2xl glass-panel border border-emerald-500/20 bg-emerald-500/5 flex items-start gap-3.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Automatic Duration Stacking Guarantee
              </h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                If you already have an active subscription, purchasing another plan will never cut short your remaining time. The new duration is seamlessly added to your existing expiry date (<code className="text-emerald-400 font-mono">Existing Expiry + New Duration</code>), and credits are immediately credited.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: PAYMENT HISTORY TABLE
          ===================================================================== */}
      {activeTab === 'history' && (
        <Card padding="none" className="overflow-hidden animate-in fade-in duration-200">
          <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Manual Payment History</h3>
              <p className="text-xs text-slate-400">Track all your submitted verification forms and admin review outcomes.</p>
            </div>
            <Button variant="ghost" size="sm" onClick={loadData} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
              Refresh
            </Button>
          </div>

          {myPayments.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              <History className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p>No payment requests submitted yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider bg-white/5">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Plan</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">TrxID / Reference</th>
                    <th className="py-3 px-4">Payment Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Notes / Rejection Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {myPayments.map((p) => {
                    const statusBadgeVariant =
                      p.status === 'approved' ? 'emerald' : p.status === 'rejected' ? 'rose' : 'amber';
                    return (
                      <tr key={p.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-300">#{p.id}</td>
                        <td className="py-3.5 px-4 font-bold text-white">{p.plan_name}</td>
                        <td className="py-3.5 px-4 text-slate-300">{p.payment_method_name}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-200">
                          {p.currency === 'BDT' ? '৳' : '$'}{p.amount_paid.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-indigo-400 font-semibold">{p.transaction_id}</td>
                        <td className="py-3.5 px-4 text-slate-400">{p.payment_date}</td>
                        <td className="py-3.5 px-4">
                          <Badge variant={statusBadgeVariant} size="sm" className="capitalize font-bold">
                            {p.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs text-slate-300">
                          {p.status === 'rejected' && p.rejection_reason ? (
                            <span className="text-rose-400 font-medium">{p.rejection_reason}</span>
                          ) : (
                            <span className="text-slate-500">{p.additional_note || '—'}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* =====================================================================
          TAB 3: CREDIT LEDGER
          ===================================================================== */}
      {activeTab === 'credits' && (
        <Card padding="none" className="overflow-hidden animate-in fade-in duration-200">
          <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Credit Balance Transactions</h3>
              <p className="text-xs text-slate-400">Complete audit trail of additions, bonuses, and generation deductions.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Balance:</span>
              <span className="px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold text-xs">
                {user?.credits ?? 0} Credits
              </span>
            </div>
          </div>

          {myCreditHistory.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              <Coins className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p>No credit transactions recorded yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider bg-white/5">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {myCreditHistory.map((t) => (
                    <tr key={t.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                        {new Date(t.created_at).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={t.amount > 0 ? 'emerald' : 'slate'}
                          size="sm"
                          className="capitalize font-mono"
                        >
                          {t.transaction_type}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold">
                        <span className={t.amount > 0 ? 'text-emerald-400' : 'text-slate-400'}>
                          {t.amount > 0 ? `+${t.amount}` : t.amount}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-200">{t.description}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-300">
                        {t.balance_after !== null && t.balance_after !== undefined ? t.balance_after : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* =====================================================================
          CHECKOUT & PAYMENT VERIFICATION MODAL
          ===================================================================== */}
      {checkoutModalOpen && selectedPlan && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-20 sm:pt-24 pb-12 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl glass-card border border-white/15 p-6 sm:p-8 my-4 shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Close Button */}
            <button
              onClick={() => setCheckoutModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Close modal"
            >
              <XCircle className="w-5 h-5" />
            </button>

            {/* Modal Title */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold uppercase text-indigo-400">Manual Payment Checkout</span>
              </div>
              <h2 className="text-2xl font-black text-white">
                Subscribe to {selectedPlan.name}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Amount to send:{' '}
                <strong className="text-emerald-400 text-sm font-mono">
                  {selectedPlan.currency === 'BDT' ? '৳' : '$'}{Number(selectedPlan.final_price ?? selectedPlan.price).toLocaleString()}
                </strong>{' '}
                for {selectedPlan.credit_amount} Credits ({selectedPlan.duration_value} {selectedPlan.duration_unit})
              </p>
            </div>

            {/* Step 1: Payment Method Selection */}
            <div className="mb-6">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                Step 1: Choose Payment Channel
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {paymentMethods.map((m) => {
                  const isSelected = selectedMethod?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethod(m)}
                      className={`p-3 rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer border ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500/15 shadow-md shadow-indigo-500/20 text-white'
                          : 'border-white/10 glass-card text-slate-400 hover:text-white hover:border-white/20'
                      }`}
                    >
                      {m.type === 'bank' ? (
                        <Building className="w-5 h-5 text-indigo-400 mb-1" />
                      ) : (
                        <Smartphone className="w-5 h-5 text-pink-400 mb-1" />
                      )}
                      <span className="text-xs font-bold leading-tight">{m.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Payment Account Details & Instructions */}
            {selectedMethod && (
              <div className="p-4 rounded-2xl glass-card border border-indigo-500/30 bg-indigo-500/5 mb-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Send money to this {selectedMethod.name} account:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedMethod.account_number, 'account')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 transition-colors cursor-pointer"
                  >
                    {copiedKey === 'account' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'account' ? 'Copied' : 'Copy Number'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-1 font-mono text-xs">
                  <p className="text-slate-400">
                    Account / Number:{' '}
                    <span className="text-emerald-400 font-bold text-sm tracking-wide">
                      {selectedMethod.account_number}
                    </span>
                  </p>
                  {selectedMethod.account_name && (
                    <p className="text-slate-400">Account Name: <span className="text-white">{selectedMethod.account_name}</span></p>
                  )}
                  {selectedMethod.bank_name && (
                    <p className="text-slate-400">Bank Name: <span className="text-white">{selectedMethod.bank_name}</span></p>
                  )}
                  {selectedMethod.branch_name && (
                    <p className="text-slate-400">Branch: <span className="text-white">{selectedMethod.branch_name}</span></p>
                  )}
                  {selectedMethod.routing_number && (
                    <p className="text-slate-400">Routing Number: <span className="text-white">{selectedMethod.routing_number}</span></p>
                  )}
                </div>

                {selectedMethod.instructions && (
                  <p className="text-[11px] text-slate-400 leading-relaxed italic">
                    Instructions: {selectedMethod.instructions}
                  </p>
                )}
              </div>
            )}

            {/* Step 3: Payment Verification Form */}
            <form onSubmit={handleSubmitPayment} className="space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Step 2: Submit Verification Form
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Your Full Name"
                  placeholder="e.g. Abu Sayeed"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={formErrors.fullName}
                  helperText="Auto-filled from your profile"
                  required
                />
                <Input
                  label="Your Email Address"
                  type="email"
                  placeholder="e.g. you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={formErrors.email}
                  helperText="Auto-filled from your profile"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Sender Account / Mobile Number"
                  placeholder="e.g. 017XXXXXXXX / A/C number paid from"
                  value={senderAccount}
                  onChange={(e) => setSenderAccount(e.target.value)}
                  error={formErrors.senderAccount}
                  required
                />
                <Input
                  label="Transaction ID (TrxID / Reference)"
                  placeholder="e.g. 9J28DA72K"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  error={formErrors.transactionId}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Automatically Filled & Locked Amount Paid Field */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Amount Paid ({selectedPlan.currency || 'BDT'})
                    </label>
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      <Lock className="w-3 h-3" /> Exact Plan Price
                    </span>
                  </div>
                  <div className="relative rounded-xl overflow-hidden">
                    <input
                      type="text"
                      value={`${selectedPlan.currency === 'BDT' ? '৳' : '$'}${Number(selectedPlan.final_price ?? selectedPlan.price).toLocaleString()} ${selectedPlan.currency || 'BDT'}`}
                      readOnly
                      disabled
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm font-black font-mono bg-slate-900/90 text-emerald-400 border border-emerald-500/30 cursor-not-allowed select-none shadow-inner"
                      title="Amount is fixed to the selected plan price and cannot be modified."
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Auto-set to {selectedPlan.name}&apos;s verified pricing ({selectedPlan.discount_percentage ? `${selectedPlan.discount_percentage}% discount applied` : 'Standard price'}).
                  </p>
                </div>

                {/* 2. Payment Date & Time Field */}
                <Input
                  label="Payment Date & Time"
                  placeholder="e.g. 2026-11-10 16:30"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  error={formErrors.paymentDate}
                  required
                />
              </div>

              {/* Payment Proof Screenshot Upload */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase text-slate-300">
                  Payment Proof / Screenshot (Optional but recommended)
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card border border-white/10 hover:border-indigo-500/30 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-indigo-400" />
                    <span>Choose Screenshot</span>
                    <input type="file" accept="image/*" onChange={handleProofUpload} className="hidden" />
                  </label>
                  {paymentProof && (
                    <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Attached
                    </span>
                  )}
                </div>
              </div>

              {/* Additional Note */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase text-slate-300">Additional Note</label>
                <textarea
                  rows={2}
                  className="w-full rounded-xl p-3 text-xs glass-input"
                  placeholder="Any extra info (e.g. 'Sent via bKash personal send money option')..."
                  value={additionalNote}
                  onChange={(e) => setAdditionalNote(e.target.value)}
                />
              </div>

              <div className="pt-2 flex items-center gap-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="flex-1"
                  isLoading={isSubmitting}
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Submit Payment Verification
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => setCheckoutModalOpen(false)}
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
