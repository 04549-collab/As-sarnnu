import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('arsenic_auth_token');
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
    if (error.response?.status === 401) {
      // Handle unauthorized - redirect to login
      localStorage.removeItem('arsenic_auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const arsenicApi = {
  // Stations
  getStations: () => api.get('/stations/'),
  getStation: (id) => api.get(`/stations/${id}/`),
  createStation: (data) => api.post('/stations/', data),
  updateStation: (id, data) => api.patch(`/stations/${id}/`, data),
  deleteStation: (id) => api.delete(`/stations/${id}/`),

  // Measurements
  getMeasurements: (params = {}) => api.get('/measurements/', { params }),
  getMeasurement: (id) => api.get(`/measurements/${id}/`),
  createMeasurement: (data) => api.post('/measurements/', data),
  bulkCreateMeasurements: (data) => api.post('/measurements/bulk/', data),

  // Predictions
  getPredictions: (params = {}) => api.get('/predictions/', { params }),
  getPrediction: (stationId) => api.get(`/predictions/${stationId}/`),
  runPrediction: (stationId, options = {}) => api.post(`/predictions/${stationId}/run/`, options),
  getModelInfo: () => api.get('/predictions/model/info/'),

  // Summary/Stats
  getSummaryStats: () => api.get('/summary/'),
  getStationStats: (stationId) => api.get(`/summary/${stationId}/`),

  // Export
  exportMeasurements: (params = {}) => api.get('/export/measurements/', { 
    params, 
    responseType: 'blob' 
  }),

  // Health check
  healthCheck: () => api.get('/health/'),
};

export default api;