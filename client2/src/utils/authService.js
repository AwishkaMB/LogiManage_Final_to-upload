import { loginUser, registerUser, sendSignupOtp } from './api';
import { showSuccess, showError, showInfo } from './notificationService';

export const login = async (email, password) => {
  try {
    const response = await loginUser({ email, password });
    
    if (response.success) {
      localStorage.setItem('token', response.token);
      localStorage.setItem('currentUser', JSON.stringify(response.user));
      return response.user;
    }
    
    return null;
  } catch (error) {
    console.error('Login error:', error);
    return null;
  }
};

export const sendOtpForSignup = async (email) => {
  try {
    const response = await sendSignupOtp({ email });
    return response;
  } catch (error) {
    return { success: false, message: error.message || 'Unable to request OTP' };
  }
};

export const register = async (email, name, password, role, serviceNumber, otp = null) => {
  try {
    const payload = { email, name, password, role, serviceNumber };
    if (otp) payload.otp = otp;

    const response = await registerUser(payload);
    
    if (response.success) {
      return { 
        success: true, 
        user: response.user 
      };
    }
    
    return { 
      success: false, 
      message: response.message || 'Registration failed. Please try again.' 
    };
  } catch (error) {
    return { 
      success: false, 
      message: error.message || 'Registration failed. Please try again.'
    };
  }
};

export const isAuthenticated = () => {
  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('currentUser');
  return !!token && !!userString;
};

export const getCurrentUser = () => {
  const userString = localStorage.getItem('currentUser');
  
  if (!userString) {
    return null;
  }
  
  try {
    return JSON.parse(userString);
  } catch (error) {
    console.error('Error parsing user data:', error);
    localStorage.removeItem('currentUser');
    return null;
  }
};

export const getToken = () => {
  return localStorage.getItem('token');
};

export const getUserRole = () => {
  const user = getCurrentUser();
  return user ? user.role : localStorage.getItem('userRole');
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('currentUser');
  localStorage.removeItem('userRole');
  localStorage.removeItem('userName');
  localStorage.removeItem('userEmail');
  localStorage.removeItem('historyViewedThisSession');
};
