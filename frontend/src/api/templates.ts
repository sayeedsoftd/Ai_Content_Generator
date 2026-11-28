import { apiClient } from './client';
import { ContentTemplate, HealthCheckResponse } from '../types';

export const templateApi = {
  async getTemplates(): Promise<ContentTemplate[]> {
    const res = await apiClient.get<ContentTemplate[]>('/templates');
    return res.data;
  },
};

export const healthApi = {
  async check(): Promise<HealthCheckResponse> {
    const res = await apiClient.get<HealthCheckResponse>('/health');
    return res.data;
  },
};
