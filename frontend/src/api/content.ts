import { apiClient } from './client';
import { GeneratedContent, GenerateContentPayload, SaveContentPayload, PaginatedResult, DashboardStats } from '../types';

export interface HistoryQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  tool_type?: string;
  content_type?: string;
  date_filter?: string;
  start_date?: string;
  end_date?: string;
  favorite_only?: boolean;
}

export const contentApi = {
  async getStats(): Promise<DashboardStats> {
    const res = await apiClient.get<DashboardStats>('/content/stats');
    return res.data;
  },

  async generate(payload: GenerateContentPayload): Promise<GeneratedContent> {
    const res = await apiClient.post<GeneratedContent>('/content/generate', payload);
    return res.data;
  },

  async save(payload: SaveContentPayload): Promise<GeneratedContent> {
    const res = await apiClient.post<GeneratedContent>('/content/save', payload);
    return res.data;
  },

  async getHistory(params?: HistoryQueryParams): Promise<PaginatedResult<GeneratedContent>> {
    const res = await apiClient.get<PaginatedResult<GeneratedContent>>('/content/history', { params });
    return res.data;
  },

  async getById(id: number): Promise<GeneratedContent> {
    const res = await apiClient.get<GeneratedContent>(`/content/${id}`);
    return res.data;
  },

  async update(
    id: number,
    data: Partial<{
      title: string;
      generated_text: string;
      generated_content: string;
      language: string;
      is_favorite: boolean;
    }>
  ): Promise<GeneratedContent> {
    const res = await apiClient.patch<GeneratedContent>(`/content/${id}`, data);
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/content/${id}`);
  },

  async favorite(id: number): Promise<GeneratedContent> {
    const res = await apiClient.post<GeneratedContent>(`/content/${id}/favorite`);
    return res.data;
  },

  async unfavorite(id: number): Promise<GeneratedContent> {
    const res = await apiClient.delete<GeneratedContent>(`/content/${id}/favorite`);
    return res.data;
  },

  async download(id: number, format: 'md' | 'txt' = 'md', defaultFilename?: string): Promise<void> {
    const res = await apiClient.get(`/content/${id}/download`, {
      params: { format },
      responseType: 'blob'
    });
    const blob = new Blob([res.data], { type: format === 'md' ? 'text/markdown' : 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultFilename ? `${defaultFilename}.${format}` : `omnigen_content_${id}.${format}`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
};
