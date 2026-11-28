import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' && API_BASE_URL.includes('localhost')) {
  console.warn(
    '[OmniGen AI] VITE_API_BASE_URL is currently pointing to localhost in production. ' +
    'Please set VITE_API_BASE_URL in your Vercel project environment variables and redeploy.'
  );
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120000, // 120s timeout for deep AI generation tasks
});

// Request interceptor to attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('omni_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle unauthorized access & standard error messages
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token and trigger sign-in redirect if needed
      localStorage.removeItem('omni_token');
      localStorage.removeItem('omni_user');
      if (window.location.pathname.startsWith('/app')) {
        window.location.href = '/login?expired=1';
      }
    }
    return Promise.reject(error);
  }
);
