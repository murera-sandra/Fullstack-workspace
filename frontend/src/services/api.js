import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 second timeout
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ERR_CONNECTION_REFUSED') {
      console.error('Backend server is not running. Please start the backend server on port 5000');
      // You can show a user-friendly message here
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: async (credentials) => {
    try {
      const response = await api.post('/auth/login', credentials);
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },

  register: async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  },

  changePassword: async (data) => {
    try {
      const response = await api.post('/auth/change-password', data);
      return response.data;
    } catch (error) {
      console.error('Change password error:', error);
      throw error;
    }
  },
};

// Spare Parts API
export const sparePartsAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/spare-parts');
      return response.data;
    } catch (error) {
      console.error('Error fetching spare parts:', error);
      throw error;
    }
  },

  getById: async (id) => {
    try {
      const response = await api.get(`/spare-parts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching spare part:', error);
      throw error;
    }
  },

  create: async (data) => {
    try {
      const response = await api.post('/spare-parts', data);
      return response.data;
    } catch (error) {
      console.error('Error creating spare part:', error);
      throw error;
    }
  },

  update: async (id, data) => {
    try {
      const response = await api.put(`/spare-parts/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating spare part:', error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await api.delete(`/spare-parts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting spare part:', error);
      throw error;
    }
  },
};

// Stock In API
export const stockInAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/stock-in');
      return response.data;
    } catch (error) {
      console.error('Error fetching stock in:', error);
      throw error;
    }
  },

  getById: async (id) => {
    try {
      const response = await api.get(`/stock-in/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching stock in:', error);
      throw error;
    }
  },

  create: async (data) => {
    try {
      const response = await api.post('/stock-in', data);
      return response.data;
    } catch (error) {
      console.error('Error creating stock in:', error);
      throw error;
    }
  },

  update: async (id, data) => {
    try {
      const response = await api.put(`/stock-in/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating stock in:', error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await api.delete(`/stock-in/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting stock in:', error);
      throw error;
    }
  },
};

// Stock Out API
export const stockOutAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/stock-out');
      return response.data;
    } catch (error) {
      console.error('Error fetching stock out:', error);
      throw error;
    }
  },

  getById: async (id) => {
    try {
      const response = await api.get(`/stock-out/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching stock out:', error);
      throw error;
    }
  },

  create: async (data) => {
    try {
      const response = await api.post('/stock-out', data);
      return response.data;
    } catch (error) {
      console.error('Error creating stock out:', error);
      throw error;
    }
  },

  update: async (id, data) => {
    try {
      const response = await api.put(`/stock-out/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating stock out:', error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await api.delete(`/stock-out/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting stock out:', error);
      throw error;
    }
  },

  getDailyStockOutReport: async () => {
    try {
      const response = await api.get('/stock-out/reports/daily-stockout');
      return response.data;
    } catch (error) {
      console.error('Error fetching daily stock out report:', error);
      throw error;
    }
  },

  getDailyStockStatusReport: async () => {
    try {
      const response = await api.get('/stock-out/reports/daily-status');
      return response.data;
    } catch (error) {
      console.error('Error fetching daily stock status report:', error);
      throw error;
    }
  },
};

export default api;