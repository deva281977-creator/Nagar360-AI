import axios from 'axios';
import { Capacitor } from '@capacitor/core';

const getBaseUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    // Android emulator loopback or custom configured mobile host
    return window.NAGAR360_API_URL || 'http://10.0.2.2:5000/api';
  }
  return '/api';
};

const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('nagar360_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register') && window.location.pathname !== '/') {
        localStorage.removeItem('nagar360_token');
        localStorage.removeItem('nagar360_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  getDemoUsers: () => api.get('/auth/demo-users'),
};

export const departmentsApi = {
  getAll: (params) => api.get('/departments', { params }),
  getById: (id) => api.get(`/departments/${id}`),
  update: (id, data) => api.put(`/departments/${id}`, data),
};

export const complaintsApi = {
  analyze: (data) => api.post('/complaints/analyze', data),
  create: (data) => api.post('/complaints', data),
  getAll: (params) => api.get('/complaints', { params }),
  getById: (id) => api.get(`/complaints/${id}`),
  updateStatus: (id, data) => api.patch(`/complaints/${id}/status`, data),
  officerAction: (id, data) => api.post(`/complaints/${id}/officer-action`, data),
  submitResolution: (id, data) => api.post(`/complaints/${id}/resolution`, data),
  verifyResolution: (id, data) => api.post(`/complaints/${id}/verify`, data),
  reassign: (id, data) => api.post(`/complaints/${id}/reassign`, data),
  confirm: (id, data) => api.post(`/complaints/${id}/confirm`, data),
  submitFeedback: (id, data) => api.post(`/complaints/${id}/feedback`, data),
};

export const masterComplaintsApi = {
  getAll: (params) => api.get('/master-complaints', { params }),
  getById: (id) => api.get(`/master-complaints/${id}`),
  confirm: (id, data) => api.post(`/master-complaints/${id}/confirm`, data),
  manualLink: (id, data) => api.post(`/master-complaints/${id}/manual-link`, data),
};

export const officersApi = {
  getAll: (params) => api.get('/officers', { params }),
  getById: (id) => api.get(`/officers/${id}`),
  toggleAvailability: (id, isAvailable) => api.patch(`/officers/${id}/availability`, { is_available: isAvailable }),
};

export const analyticsApi = {
  getDashboard: (params) => api.get('/analytics/dashboard', { params }),
};

export const geoApi = {
  reverseGeocode: (lat, lng) => api.get('/geo/reverse-geocode', { params: { lat, lng } }),
  getNearbyComplaints: (lat, lng, radius = 1500) =>
    api.get('/geo/nearby-complaints', { params: { lat, lng, radius } }),
};

export const notificationsApi = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
};

export const aiApi = {
  chat: (data) => api.post('/ai/chat', data),
  classifyText: (data) => api.post('/ai/classify-text', data),
  analyzeImage: (data) => {
    if (data instanceof FormData) {
      return api.post('/ai/analyze-image', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post('/ai/analyze-image', data);
  },
  transcribeAudio: (file, language = 'en') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('language', language);
    return api.post('/ai/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  synthesize: (data) => api.post('/ai/synthesize', data),
};

export const uploadApi = {
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  uploadAudio: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export default api;
