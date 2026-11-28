import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Building,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  RotateCcw,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { billingApi } from '../../api/billing';
import { PaymentMethod } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export const AdminPaymentMethodsPage: React.FC = () => {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal states
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form Fields
  const [name, setName] = useState<string>('');
  const [type, setType] = useState<'bkash' | 'nagad' | 'rocket' | 'bank'>('bkash');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [accountName, setAccountName] = useState<string>('');
  const [bankName, setBankName] = useState<string>('');
  const [branchName, setBranchName] = useState<string>('');
  const [routingNumber, setRoutingNumber] = useState<string>('');
  const [instructions, setInstructions] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);

  const fetchMethods = async () => {
    try {
      setLoading(true);
      const data = await billingApi.adminGetPaymentMethods();
      setMethods(data);
    } catch {
      toast.error('Failed to load payment methods');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMethods();
  }, []);

  const openCreateModal = () => {
    setEditingMethod(null);
    setName('bKash Personal');
    setType('bkash');
    setAccountNumber('');
    setAccountName('');
    setBankName('');
    setBranchName('');
    setRoutingNumber('');
    setInstructions('Send Money to Personal number. Save TrxID.');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (m: PaymentMethod) => {
    setEditingMethod(m);
    setName(m.name);
    setType(m.type);
    setAccountNumber(m.account_number);
    setAccountName(m.account_name || '');
    setBankName(m.bank_name || '');
    setBranchName(m.branch_name || '');
    setRoutingNumber(m.routing_number || '');
    setInstructions(m.instructions || '');
    setIsActive(m.is_active);
    setModalOpen(true);
  };

  const handleSaveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !accountNumber.trim()) {
      toast.error('Name and Account Number are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        type,
        account_number: accountNumber.trim(),
        account_name: accountName.trim() || undefined,
        bank_name: bankName.trim() || undefined,
        branch_name: branchName.trim() || undefined,
        routing_number: routingNumber.trim() || undefined,
        instructions: instructions.trim() || undefined,
        is_active: isActive,
      };

      if (editingMethod) {
        await billingApi.adminUpdatePaymentMethod(editingMethod.id, payload);
        toast.success(`Payment channel '${name}' updated!`);
      } else {
        await billingApi.adminCreatePaymentMethod(payload);
        toast.success(`Payment channel '${name}' created!`);
      }

      setModalOpen(false);
      fetchMethods();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to save payment channel');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (m: PaymentMethod) => {
    try {
      await billingApi.adminUpdatePaymentMethod(m.id, { is_active: !m.is_active });
      toast.success(`${m.name} is now ${!m.is_active ? 'Active' : 'Disabled'}`);
      fetchMethods();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDeleteMethod = async (id: number) => {
    try {
      await billingApi.adminDeletePaymentMethod(id);
      toast.success('Payment method removed');
      setDeleteConfirmId(null);
      fetchMethods();
    } catch {
      toast.error('Failed to delete payment method');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Financial Gateway
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Manual Payment Methods & Accounts
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Configure mobile banking personal numbers (bKash, Nagad, Rocket) and direct Bank Account details shown to customers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="md" onClick={openCreateModal} leftIcon={<Plus className="w-4 h-4" />}>
            Add Payment Method
          </Button>
          <Button variant="secondary" size="md" onClick={fetchMethods} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Methods Cards */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Spinner size="lg" />
          <p className="text-xs text-slate-400">Loading payment channels...</p>
        </div>
      ) : methods.length === 0 ? (
        <Card className="py-16 text-center text-slate-400 text-xs">
          <Smartphone className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p>No payment channels configured yet. Click "Add Payment Method" above.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {methods.map((m) => (
            <Card
              key={m.id}
              padding="lg"
              className={`flex flex-col justify-between ${!m.is_active ? 'opacity-60 border-dashed' : ''}`}
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                      {m.type === 'bank' ? <Building className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">{m.name}</h3>
                      <span className="text-[10px] font-mono uppercase text-slate-400">{m.type} channel</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleActive(m)}
                    className="cursor-pointer"
                    title="Click to toggle status"
                  >
                    <Badge variant={m.is_active ? 'emerald' : 'slate'} size="sm">
                      {m.is_active ? 'Active' : 'Disabled'}
                    </Badge>
                  </button>
                </div>

                {/* Account Details Box */}
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/5 space-y-1.5 font-mono text-xs my-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-sans">Number / A/C:</span>
                    <strong className="text-emerald-400 text-sm tracking-wider">{m.account_number}</strong>
                  </div>
                  {m.account_name && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-sans">Account Name:</span>
                      <span className="text-white">{m.account_name}</span>
                    </div>
                  )}
                  {m.bank_name && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-sans">Bank:</span>
                      <span className="text-white">{m.bank_name}</span>
                    </div>
                  )}
                  {m.branch_name && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-sans">Branch:</span>
                      <span className="text-slate-300">{m.branch_name}</span>
                    </div>
                  )}
                </div>

                {m.instructions && (
                  <p className="text-xs text-slate-400 italic leading-relaxed">
                    "{m.instructions}"
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2 mt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => openEditModal(m)}
                  leftIcon={<Edit className="w-3.5 h-3.5" />}
                >
                  Edit Information
                </Button>

                {deleteConfirmId === m.id ? (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDeleteMethod(m.id)}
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
                    onClick={() => setDeleteConfirmId(m.id)}
                    title="Delete Method"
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
          MODAL: ADD / EDIT PAYMENT METHOD
          ===================================================================== */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl glass-card border border-white/15 p-6 sm:p-7 shadow-2xl my-6">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <XCircle className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-black text-white mb-1">
              {editingMethod ? `Edit: ${editingMethod.name}` : 'Add Manual Payment Method'}
            </h2>
            <p className="text-xs text-slate-400 mb-5">
              Enter the exact account number and instructions shown to users during manual checkout.
            </p>

            <form onSubmit={handleSaveMethod} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Display Name"
                  placeholder="e.g. bKash Personal, Dutch-Bangla Bank"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase text-slate-300">Channel Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full rounded-xl px-3 py-2 text-xs glass-input"
                  >
                    <option value="bkash">bKash</option>
                    <option value="nagad">Nagad</option>
                    <option value="rocket">Rocket</option>
                    <option value="bank">Bank Account</option>
                  </select>
                </div>
              </div>

              <Input
                label="Account Number / Phone Number"
                placeholder={type === 'bank' ? 'e.g. 115.120.0098765' : 'e.g. 017XXXXXXXX'}
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                required
              />

              {type === 'bank' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Account Name"
                      placeholder="e.g. OmniGen AI Tech Ltd."
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                    />
                    <Input
                      label="Bank Name"
                      placeholder="e.g. Dutch-Bangla Bank PLC"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Branch Name"
                      placeholder="e.g. Gulshan Branch, Dhaka"
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                    />
                    <Input
                      label="Routing Number"
                      placeholder="e.g. 090271638"
                      value={routingNumber}
                      onChange={(e) => setRoutingNumber(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase text-slate-300">
                  Payment Instructions for Users
                </label>
                <textarea
                  rows={2}
                  className="w-full rounded-xl p-3 text-xs glass-input"
                  placeholder="e.g. Send Money to Personal number. Save the TrxID and attach screenshot..."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-semibold pt-1">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-0"
                />
                <span>Active (Enable and show to users on checkout)</span>
              </label>

              <div className="pt-3 flex items-center gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="flex-1"
                  isLoading={isSubmitting}
                >
                  {editingMethod ? 'Save Changes' : 'Add Payment Channel'}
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
