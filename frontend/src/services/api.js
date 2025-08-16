
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add language header if available
    const language = localStorage.getItem('preferredLanguage') || 'en';
    config.headers['Accept-Language'] = language;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

// Document API
export const documentAPI = {
  upload: (formData) => api.post('/documents/upload', formData),
  uploadText: (data) => api.post('/documents/text', data),
  getStats: () => api.get('/documents/stats'),
  getByLanguage: (language) => api.get(`/documents/language/${language}`),
  delete: (documentId) => api.delete(`/documents/${documentId}`),
};

// Query API
export const queryAPI = {
  query: (data) => api.post('/query', data),
  crossLanguageQuery: (data) => api.post('/query/cross-language', data),
  translateQuery: (data) => api.post('/query/translate', data),
  detectLanguage: (data) => api.post('/query/detect-language', data),
  getSuggestions: (language) => api.get(`/query/suggestions/${language}`),
};

// Language API
export const languageAPI = {
  getSupported: () => api.get('/languages/supported'),
  detect: (data) => api.post('/languages/detect', data),
  translate: (data) => api.post('/languages/translate', data),
  batchTranslate: (data) => api.post('/languages/translate/batch', data),
  getInfo: (languageCode) => api.get(`/languages/info/${languageCode}`),
};

// Health check
export const healthCheck = () => api.get('/health');

export default api;
