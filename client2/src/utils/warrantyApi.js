import api from './api';

export const updateWarrantyDate = async (itemId, warrantyDate) => {
  try {
    const response = await api.put(`/items/incoming/${itemId}/warranty`, { warrantyDate });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Server error' };
  }
};
