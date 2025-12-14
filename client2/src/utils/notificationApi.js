export const clearAllNotifications = async () => {
  const token = localStorage.getItem('token');
  await axios.delete(`${API_URL}/clear`, {
    headers: { Authorization: `Bearer ${token}` }
  });
};
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/notifications';

export const fetchNotifications = async () => {
  const token = localStorage.getItem('token');
  const response = await axios.get(API_URL, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data.data;
};

export const markNotificationRead = async (id) => {
  const token = localStorage.getItem('token');
  await axios.put(`${API_URL}/${id}/read`, {}, {
    headers: { Authorization: `Bearer ${token}` }
  });
};
