import { apiClient } from './client';
import {
  AuthResponse,
  User,
  GoogleAuthPayload,
  UpdateProfilePayload,
  ChangePasswordPayload,
  DeleteAccountPayload,
} from '../types';

export const authApi = {
  async register(data: { email: string; password: string; name?: string }): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>('/auth/register', data);
    return res.data;
  },

  async login(data: { email: string; password: string }): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>('/auth/login', data);
    return res.data;
  },

  async googleAuth(payload: GoogleAuthPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>('/auth/google', payload);
    return res.data;
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get<User>('/auth/me');
    return res.data;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<User> {
    const res = await apiClient.patch<User>('/auth/profile', payload);
    return res.data;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<{ success: boolean; message: string; access_token?: string }> {
    const res = await apiClient.post<{ success: boolean; message: string; access_token?: string }>('/auth/change-password', payload);
    return res.data;
  },

  async logoutAll(): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post<{ success: boolean; message: string }>('/auth/logout-all');
    return res.data;
  },

  async deleteAccount(payload: DeleteAccountPayload): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>('/auth/account', {
      data: payload,
    });
    return res.data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore if server unreachable
    }
  },
};
