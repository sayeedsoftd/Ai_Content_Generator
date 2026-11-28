import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  RotateCcw,
  Eye,
  AlertCircle,
  Building,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Check,
  X
} from 'lucide-react';
import { billingApi } from '../../api/billing';
import { PaymentRequest, PaymentMethod } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Input } from '../../components/common/Input';
import toast from 'react-hot-toast';

export const AdminPaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters & Pagination
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Review & Detail Modal
  const [selectedPayment, setSelectedPayment] = useState<PaymentRequest | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [rejectionModalOpen, setRejectionModalOpen] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await billingApi.adminGetPayments({
        status: statusFilter === 'all' ? undefined : statusFilter,
        payment_method_id: methodFilter === 'all' ? undefined : Number(methodFilter),
        search: searchQuery.trim() || undefined,
        page,
        page_size: 15,
      });

      setPayments(res.items);
      setTotalPages(res.total_pages);
      setTotalCount(res.total);
    } catch (err) {
      toast.error('Failed to load payment requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchMethods = async () => {
    try {
      const data = await billingApi.adminGetPaymentMethods();
      setMethods(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchMethods();
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [statusFilter, methodFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchPayments();
  };

  const openReviewModal = (payment: PaymentRequest) => {
    setSelectedPayment(payment);
    setReviewModalOpen(true);
  };

  const handleApprove = async () => {
    if (!selectedPayment) return;
    setIsProcessing(true);
    try {
      await billingApi.adminReviewPayment(selectedPayment.id, 'approve');
      toast.success(`Payment #${selectedPayment.id} approved! Plan activated and credits granted.`);
      setReviewModalOpen(false);
      setSelectedPayment(null);
      fetchPayments();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to approve payment');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedPayment || !rejectionReason.trim()) {
      toast.error('Please enter a rejection reason.');
      return;
    }
    setIsProcessing(true);
    try {
      await billingApi.adminReviewPayment(selectedPayment.id, 'reject', rejectionReason.trim());
      toast.success(`Payment #${selectedPayment.id} rejected.`);
      setRejectionModalOpen(false);
      setReviewModalOpen(false);
      setRejectionReason('');
      setSelectedPayment(null);
      fetchPayments();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to reject payment');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Administration
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Manual Payment Review Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Review customer manual payments (bKash, Nagad, Rocket, Bank), verify transaction IDs, and activate subscriptions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={fetchPayments} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card padding="md" className="space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Search by TrxID, Customer Email, Name, Sender Account..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl text-xs glass-input font-semibold"
            >
              <option value="pending">Status: Pending Verification</option>
              <option value="approved">Status: Approved</option>
              <option value="rejected">Status: Rejected</option>
              <option value="all">Status: All Statuses</option>
            </select>

            {/* Payment Method Filter */}
            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl text-xs glass-input font-semibold"
            >
              <option value="all">All Methods</option>
              {methods.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <Button type="submit" variant="primary" size="md">
              Filter
            </Button>
          </div>
        </form>
      </Card>

      {/* Payments Table */}
      <Card padding="none" className="overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <Spinner size="lg" />
            <p className="text-xs text-slate-400">Loading payment requests...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <CreditCard className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p>No payment requests found matching your filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider bg-white/5">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Method & Sender</th>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {payments.map((p) => {
                  const statusBadgeVariant =
                    p.status === 'approved' ? 'emerald' : p.status === 'rejected' ? 'rose' : 'amber';
                  return (
                    <tr key={p.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-300">#{p.id}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-white">{p.full_name}</p>
                        <p className="text-[11px] text-slate-400">{p.email}</p>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-200">{p.plan_name}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-white">{p.payment_method_name}</span>
                        <p className="text-[11px] text-slate-400 font-mono">From: {p.sender_account}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-indigo-400 font-bold">{p.transaction_id}</td>
                      <td className="py-3.5 px-4 font-bold text-white">
                        {p.currency === 'BDT' ? '৳' : '$'}{p.amount_paid.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={statusBadgeVariant} size="sm" className="capitalize font-bold">
                          {p.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">{p.payment_date}</td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openReviewModal(p)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          Review
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing Page {page} of {totalPages} ({totalCount} total requests)
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* =====================================================================
          PAYMENT REVIEW MODAL
          ===================================================================== */}
      {reviewModalOpen && selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-3xl glass-card border border-white/15 p-6 sm:p-7 shadow-2xl my-6">
            <button
              onClick={() => setReviewModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <XCircle className="w-5 h-5" />
            </button>

            <div className="mb-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                Payment Verification #{selectedPayment.id}
              </span>
              <h2 className="text-xl font-black text-white mt-0.5">
                Review Payment for {selectedPayment.plan_name}
              </h2>
            </div>

            {/* Payment Summary Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs mb-5 p-3.5 rounded-2xl bg-slate-900/80 border border-white/5">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Customer</span>
                <span className="font-bold text-white">{selectedPayment.full_name}</span>
                <p className="text-slate-400 font-mono text-[11px]">{selectedPayment.email}</p>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Amount Paid</span>
                <span className="font-bold text-emerald-400 text-sm">
                  {selectedPayment.currency === 'BDT' ? '৳' : '$'}{selectedPayment.amount_paid.toLocaleString()}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Channel / Method</span>
                <span className="font-bold text-white">{selectedPayment.payment_method_name}</span>
                <p className="text-slate-400 font-mono text-[11px]">Paid From: {selectedPayment.sender_account}</p>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Transaction ID</span>
                <span className="font-mono font-bold text-indigo-400 text-sm">{selectedPayment.transaction_id}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Payment Date</span>
                <span className="text-slate-200">{selectedPayment.payment_date}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Current Status</span>
                <Badge
                  variant={selectedPayment.status === 'approved' ? 'emerald' : selectedPayment.status === 'rejected' ? 'rose' : 'amber'}
                  size="sm"
                  className="capitalize font-bold"
                >
                  {selectedPayment.status}
                </Badge>
              </div>
            </div>

            {/* Additional Note */}
            {selectedPayment.additional_note && (
              <div className="mb-5 p-3 rounded-xl bg-white/5 border border-white/5 text-xs">
                <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">Customer Note</span>
                <p className="text-slate-200 italic leading-relaxed">"{selectedPayment.additional_note}"</p>
              </div>
            )}

            {/* Proof Screenshot */}
            {selectedPayment.payment_proof ? (
              <div className="mb-6 space-y-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider block">
                  Uploaded Payment Proof / Screenshot
                </span>
                <div className="rounded-2xl overflow-hidden border border-white/10 max-h-72 bg-black flex items-center justify-center">
                  <img
                    src={selectedPayment.payment_proof}
                    alt="Payment Proof"
                    className="max-h-72 w-auto object-contain cursor-pointer"
                    onClick={() => window.open(selectedPayment.payment_proof, '_blank')}
                    title="Click to view full image in new tab"
                  />
                </div>
              </div>
            ) : (
              <div className="mb-6 p-3 rounded-xl bg-white/5 text-center text-xs text-slate-500">
                No screenshot proof was attached for this payment.
              </div>
            )}

            {/* Action Buttons */}
            {selectedPayment.status === 'pending' ? (
              <div className="flex items-center gap-3 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  className="flex-1 !bg-emerald-600 hover:!bg-emerald-500 text-white font-bold"
                  onClick={handleApprove}
                  isLoading={isProcessing}
                  leftIcon={<Check className="w-4 h-4" />}
                >
                  Approve & Activate Plan
                </Button>

                <Button
                  variant="danger"
                  size="lg"
                  className="flex-1"
                  onClick={() => setRejectionModalOpen(true)}
                  disabled={isProcessing}
                  leftIcon={<X className="w-4 h-4" />}
                >
                  Reject Request
                </Button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-white/5 text-center text-xs text-slate-400">
                This request was already finalized as <strong className="uppercase">{selectedPayment.status}</strong>.
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          REJECTION REASON MODAL
          ===================================================================== */}
      {rejectionModalOpen && selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-3xl glass-card border border-rose-500/30 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-500" /> Reject Payment Request #{selectedPayment.id}
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Please enter the reason for rejecting this payment (e.g. "TrxID not found in bKash statement", "Amount mismatch"). The user will see this message.
            </p>

            <textarea
              rows={3}
              className="w-full rounded-xl p-3 text-xs glass-input mb-4"
              placeholder="e.g. Transaction ID was invalid or funds not received..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              required
            />

            <div className="flex items-center gap-2">
              <Button
                variant="danger"
                size="md"
                className="flex-1"
                onClick={handleReject}
                isLoading={isProcessing}
              >
                Confirm Rejection
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={() => setRejectionModalOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
