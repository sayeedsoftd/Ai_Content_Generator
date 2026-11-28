import { apiClient } from './client';
import {
  SubscriptionPlan,
  PaymentMethod,
  PaymentRequest,
  UserSubscription,
  CreditTransaction,
  BillingStats,
  ToolCreditCostItem,
  PaginatedResponse,
} from '../types';

export const billingApi = {
  // --- Public & User Billing ---
  async getPlans(): Promise<SubscriptionPlan[]> {
    const res = await apiClient.get<SubscriptionPlan[]>('/billing/plans');
    return res.data;
  },

  async getPaymentMethods(): Promise<PaymentMethod[]> {
    const res = await apiClient.get<PaymentMethod[]>('/billing/payment-methods');
    return res.data;
  },

  async getToolsPricing(): Promise<ToolCreditCostItem[]> {
    const res = await apiClient.get<ToolCreditCostItem[]>('/billing/tools-pricing');
    return res.data;
  },

  async getMySubscription(): Promise<UserSubscription> {
    const res = await apiClient.get<UserSubscription>('/billing/my-subscription');
    return res.data;
  },

  async getMyPayments(): Promise<PaymentRequest[]> {
    const res = await apiClient.get<PaymentRequest[]>('/billing/my-payments');
    return res.data;
  },

  async getMyCreditHistory(): Promise<CreditTransaction[]> {
    const res = await apiClient.get<CreditTransaction[]>('/billing/my-credit-history');
    return res.data;
  },

  async submitPayment(payload: {
    plan_id: number;
    payment_method_id: number;
    full_name: string;
    email: string;
    sender_account: string;
    transaction_id: string;
    amount_paid: number;
    currency?: string;
    payment_date: string;
    payment_proof?: string;
    additional_note?: string;
  }): Promise<PaymentRequest> {
    const res = await apiClient.post<PaymentRequest>('/billing/submit-payment', payload);
    return res.data;
  },

  // --- Admin Billing & Payment Management ---
  async adminGetPayments(params?: {
    status?: string;
    payment_method_id?: number;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<PaymentRequest>> {
    const res = await apiClient.get<PaginatedResponse<PaymentRequest>>('/admin/payments', { params });
    return res.data;
  },

  async adminGetPayment(id: number): Promise<PaymentRequest> {
    const res = await apiClient.get<PaymentRequest>(`/admin/payments/${id}`);
    return res.data;
  },

  async adminReviewPayment(id: number, action: 'approve' | 'reject', rejection_reason?: string): Promise<PaymentRequest> {
    const res = await apiClient.put<PaymentRequest>(`/admin/payments/${id}/review`, {
      action,
      rejection_reason,
    });
    return res.data;
  },

  // Admin Plans CRUD
  async adminGetPlans(): Promise<SubscriptionPlan[]> {
    const res = await apiClient.get<SubscriptionPlan[]>('/admin/plans');
    return res.data;
  },

  async adminCreatePlan(data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const res = await apiClient.post<SubscriptionPlan>('/admin/plans', data);
    return res.data;
  },

  async adminUpdatePlan(id: number, data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const res = await apiClient.put<SubscriptionPlan>(`/admin/plans/${id}`, data);
    return res.data;
  },

  async adminDeletePlan(id: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/admin/plans/${id}`);
    return res.data;
  },

  // Admin Payment Methods CRUD
  async adminGetPaymentMethods(): Promise<PaymentMethod[]> {
    const res = await apiClient.get<PaymentMethod[]>('/admin/payment-methods');
    return res.data;
  },

  async adminCreatePaymentMethod(data: Partial<PaymentMethod>): Promise<PaymentMethod> {
    const res = await apiClient.post<PaymentMethod>('/admin/payment-methods', data);
    return res.data;
  },

  async adminUpdatePaymentMethod(id: number, data: Partial<PaymentMethod>): Promise<PaymentMethod> {
    const res = await apiClient.put<PaymentMethod>(`/admin/payment-methods/${id}`, data);
    return res.data;
  },

  async adminDeletePaymentMethod(id: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/admin/payment-methods/${id}`);
    return res.data;
  },

  // Admin User Account Credit & Subscription Adjustments
  async adminAdjustCredits(userId: number, amount: number, adjustment_type: string, description: string): Promise<any> {
    const res = await apiClient.post(`/admin/users/${userId}/adjust-credits`, {
      amount,
      adjustment_type,
      description,
    });
    return res.data;
  },

  async adminAdjustSubscription(userId: number, data: { plan_id?: number; extend_days?: number; reason: string }): Promise<any> {
    const res = await apiClient.post(`/admin/users/${userId}/adjust-subscription`, data);
    return res.data;
  },

  async adminGetUserBillingDetails(userId: number): Promise<any> {
    const res = await apiClient.get(`/admin/users/${userId}/billing-details`);
    return res.data;
  },

  // Admin Tool Credit Costs
  async adminGetToolCosts(): Promise<ToolCreditCostItem[]> {
    const res = await apiClient.get<ToolCreditCostItem[]>('/admin/tools/credit-costs');
    return res.data;
  },

  async adminUpdateToolCost(slug: string, credit_cost: number, is_active?: boolean): Promise<any> {
    const res = await apiClient.put(`/admin/tools/${slug}/credit-cost`, {
      credit_cost,
      is_active,
    });
    return res.data;
  },

  // Admin Billing Stats
  async adminGetBillingStats(): Promise<BillingStats> {
    const res = await apiClient.get<BillingStats>('/admin/billing/stats');
    return res.data;
  },
};
