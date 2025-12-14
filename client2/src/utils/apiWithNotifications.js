import axios from 'axios';
import { showSuccess, showError } from './notificationService';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    if (!error.notified) {
      showError('Request failed: ' + (error.message || 'Unknown error'));
      error.notified = true;
    }
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const errorMessage = error.response?.data?.message || 'Server error';
    if (!error.notified) {
      showError(errorMessage);
      error.notified = true;
    }
    return Promise.reject(error);
  }
);

export const registerUser = async (userData) => {
  try {
    const response = await api.post('/auth/register', userData);
    showSuccess('Registration successful!');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const loginUser = async (credentials) => {
  try {
    const response = await api.post('/auth/login', credentials);
    showSuccess(`Welcome, ${response.data.user.name}!`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const getCurrentUser = async () => {
  try {
    const response = await api.get('/auth/me');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const searchItems = async (orderId = '', status = '') => {
  try {
    let url = '/items/incoming';
    
    if (orderId) {
      url = `/items/incoming/search/${orderId}`;
    }
    
    if (status) {
      url += `?status=${status}`;
    }
    
    const response = await api.get(url);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const getItemById = async (itemId) => {
  try {
    const response = await api.get(`/items/incoming/${itemId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const createIncomingItem = async (itemData) => {
  try {
    const response = await api.post('/items/incoming', itemData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const updateSecurityCheck = async (itemId, securityData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/security-check`, securityData);
    showSuccess('Security check completed successfully');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const updateQualityCheck = async (itemId, qualityData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/quality-check`, qualityData);
    showSuccess('Quality check completed successfully');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const updateLogisticsProcessing = async (itemId, processingData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/logistics-processing`, processingData);
    showSuccess('Logistics processing updated successfully');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const storePartialQuantity = async (itemId, storageData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/store-partial`, storageData);
    showSuccess('Partial quantity stored successfully');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const updateDepartmentTransfer = async (itemId, transferData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/department-transfer`, transferData);
    showSuccess('Department transfer updated successfully');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const transferPartialQuantity = async (itemId, transferData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/transfer-partial`, transferData);
    showSuccess('Partial quantity transferred successfully');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export default api;
