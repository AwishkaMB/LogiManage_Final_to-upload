import axios from 'axios';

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
    return Promise.reject(error);
  }
);

// Authentication API calls
export const registerUser = async (userData) => {
  try {
    const response = await api.post('/auth/register', userData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

// Request signup OTP (will be delivered to admin for approval)
export const sendSignupOtp = async (data) => {
  try {
    const response = await api.post('/auth/send-otp', data);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const loginUser = async (credentials) => {
  try {
    const response = await api.post('/auth/login', credentials);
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

export const createIncomingItemsBatch = async (payload) => {
  // payload: { orderId, expectedDeliveryDate, supplierName, supplierContact, items: [ { itemName, quantity, description, warrantyDate } ] }
  try {
    const response = await api.post('/items/incoming/batch', payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const updateSecurityCheck = async (itemId, securityData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/security-check`, securityData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const updateQualityCheck = async (itemId, qualityData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/quality-check`, qualityData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const updateLogisticsProcessing = async (itemId, processingData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/logistics-processing`, processingData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const storePartialQuantity = async (itemId, storageData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/store-partial`, storageData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const deleteItem = async (itemId) => {
  try {
    const response = await api.delete(`/items/incoming/${itemId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const removeDamagedOrder = async (itemId) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/remove-damaged`, {});
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const updateDepartmentTransfer = async (itemId, transferData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/department-transfer`, transferData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export const transferPartialQuantity = async (itemId, transferData) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/transfer-partial`, transferData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};

export default api;
