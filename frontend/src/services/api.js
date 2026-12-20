import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor to attach JWT token if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('securemail_token');
    if (token && !['/auth/login', '/auth/register'].includes(config.url)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for centralized error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = localStorage.getItem('securemail_token');
    if (token && error.response?.status === 401 &&
        error.config?.headers?.Authorization === `Bearer ${token}`) {
      // Clear token if expired or unauthorized
      localStorage.removeItem('securemail_token');
      window.dispatchEvent(new Event('securemail:expired'));
    }
    return Promise.reject(error);
  }
);

export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;

