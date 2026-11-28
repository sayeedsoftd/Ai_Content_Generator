import { apiClient } from './client';
import {
  AdminDashboardStats,
  AdminAnalytics,
  AdminUserListItem,
  AdminUserDetail,
  AdminContentListItem,
  AdminToolItem,
  ActivityLog,
  AdminSettings,
  PaginatedResponse,
} from '../types';

export const adminApi = {
  async getDashboard(): Promise<AdminDashboardStats> {
    const res = await apiClient.get<AdminDashboardStats>('/admin/dashboard');
    return res.data;
  },

  async getUsers(params?: {
    page?: number;
    page_size?: number;
    search?: string;
    status?: string;
    role?: string;
  }): Promise<PaginatedResponse<AdminUserListItem>> {
    const res = await apiClient.get<PaginatedResponse<AdminUserListItem>>('/admin/users', { params });
    return res.data;
  },

  async getUserDetail(id: number): Promise<AdminUserDetail> {
    const res = await apiClient.get<AdminUserDetail>(`/admin/users/${id}`);
    return res.data;
  },

  async blockUser(id: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.put<{ success: boolean; message: string }>(`/admin/users/${id}/block`);
    return res.data;
  },

  async unblockUser(id: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.put<{ success: boolean; message: string }>(`/admin/users/${id}/unblock`);
    return res.data;
  },

  async deleteUser(id: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/admin/users/${id}`);
    return res.data;
  },

  async getContent(params?: {
    page?: number;
    page_size?: number;
    search?: string;
    tool_type?: string;
    user_id?: number;
    date_filter?: string;
  }): Promise<PaginatedResponse<AdminContentListItem>> {
    const res = await apiClient.get<PaginatedResponse<AdminContentListItem>>('/admin/content', { params });
    return res.data;
  },

  async getContentDetail(id: number): Promise<AdminContentListItem> {
    const res = await apiClient.get<AdminContentListItem>(`/admin/content/${id}`);
    return res.data;
  },

  async deleteContent(id: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/admin/content/${id}`);
    return res.data;
  },

  async getTools(): Promise<AdminToolItem[]> {
    const res = await apiClient.get<AdminToolItem[]>('/admin/tools');
    return res.data;
  },

  async updateToolStatus(idOrSlug: string | number, data: { is_active: boolean; is_premium?: boolean }): Promise<AdminToolItem> {
    const res = await apiClient.put<AdminToolItem>(`/admin/tools/${idOrSlug}`, data);
    return res.data;
  },

  async getAnalytics(): Promise<AdminAnalytics> {
    const res = await apiClient.get<AdminAnalytics>('/admin/analytics');
    return res.data;
  },

  async getActivityLogs(params?: {
    page?: number;
    page_size?: number;
    search?: string;
    action?: string;
  }): Promise<PaginatedResponse<ActivityLog>> {
    const res = await apiClient.get<PaginatedResponse<ActivityLog>>('/admin/activity-logs', { params });
    return res.data;
  },

  async getSettings(): Promise<AdminSettings> {
    const res = await apiClient.get<AdminSettings>('/admin/settings');
    return res.data;
  },

  async updateSettings(data: Partial<AdminSettings>): Promise<AdminSettings> {
    const res = await apiClient.put<AdminSettings>('/admin/settings', data);
    return res.data;
  },
};
