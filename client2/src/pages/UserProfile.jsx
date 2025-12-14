import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FiUser, FiMail, FiLock, FiEdit2, 
  FiUserX, FiSave, FiAlertCircle, FiCheckCircle,
  FiArrowLeft, FiEye, FiEyeOff, FiCreditCard
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser, logout } from '../utils/authService';
import api from '../utils/api';
import './UserProfile.css';

function UserProfile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    serviceNumber: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});
  const [formTouched, setFormTouched] = useState({
    name: false,
    email: false,
    serviceNumber: false,
    currentPassword: false,
    newPassword: false,
    confirmPassword: false
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      navigate('/login');
      return;
    }
    
    const fetchCurrentUser = async () => {
      try {
        const response = await api.get('/auth/me');
        if (response.data && response.data.data) {
          setUser(response.data.data);
          setFormData({
            name: response.data.data.name || '',
            email: response.data.data.email || '',
            serviceNumber: response.data.data.serviceNumber || '',
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          });
        } else {
          setUser(currentUser);
          setFormData({
            name: currentUser.name || '',
            email: currentUser.email || '',
            serviceNumber: currentUser.serviceNumber || '',
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          });
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        setUser(currentUser);
        setFormData({
          name: currentUser.name || '',
          email: currentUser.email || '',
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
      }
    };

    fetchCurrentUser();
  }, [navigate]);
  
  // Field validation functions
  const validateName = (name) => {
    if (!name || name.trim() === '') {
      return 'Name is required';
    } else if (name.trim().length < 2) {
      return 'Name must be at least 2 characters';
    }
    return '';
  };
  
  const validateEmail = (email) => {
    if (!email || email.trim() === '') {
      return 'Email is required';
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
      return 'Please enter a valid email address';
    }
    return '';
  };
  
  const validateServiceNumber = (serviceNumber) => {
    if (serviceNumber && serviceNumber.trim() !== '') {
      if (serviceNumber.trim().length < 3) {
        return 'Service number must be at least 3 characters';
      }
    }
    return '';
  };
  
  const validateCurrentPassword = (currentPassword, isChangingPassword) => {
    if (isChangingPassword && (!currentPassword || currentPassword.trim() === '')) {
      return 'Current password is required to set a new password';
    }
    return '';
  };
  
  const validateNewPassword = (newPassword) => {
    if (newPassword) {
      if (newPassword.length < 6) {
        return 'Password must be at least 6 characters';
      } else if (!/\d/.test(newPassword)) {
        return 'Password must include at least one number';
      } else if (!/[a-zA-Z]/.test(newPassword)) {
        return 'Password must include at least one letter';
      }
    }
    return '';
  };
  
  const validateConfirmPassword = (confirmPassword, newPassword) => {
    if (newPassword && (!confirmPassword || confirmPassword !== newPassword)) {
      return 'Passwords do not match';
    }
    return '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    if (formTouched[name]) {
      validateField(name, value);
    }
  };
  
  const handleBlur = (field) => {
    setFormTouched({
      ...formTouched,
      [field]: true
    });
    
    validateField(field, formData[field]);
  };
  
  // Validate a single field
  const validateField = (fieldName, value) => {
    let errorMessage = '';
    
    switch (fieldName) {
      case 'name':
        errorMessage = validateName(value);
        break;
      case 'email':
        errorMessage = validateEmail(value);
        break;
      case 'serviceNumber':
        errorMessage = validateServiceNumber(value);
        break;
      case 'currentPassword':
        errorMessage = validateCurrentPassword(value, formData.newPassword.length > 0);
        break;
      case 'newPassword':
        errorMessage = validateNewPassword(value);
        if (formTouched.confirmPassword) {
          const confirmError = validateConfirmPassword(formData.confirmPassword, value);
          setErrors(prev => ({
            ...prev,
            confirmPassword: confirmError
          }));
        }
        break;
      case 'confirmPassword':
        errorMessage = validateConfirmPassword(value, formData.newPassword);
        break;
      default:
        break;
    }
    
    setErrors(prev => ({
      ...prev,
      [fieldName]: errorMessage
    }));
    
    return errorMessage === '';
  };

  const validateForm = () => {
    setFormTouched({
      name: true,
      email: true,
      serviceNumber: true,
      currentPassword: formData.newPassword.length > 0,
      newPassword: formData.newPassword.length > 0,
      confirmPassword: formData.newPassword.length > 0
    });
    
    const isChangingPassword = formData.newPassword.length > 0;
    
    const nameError = validateName(formData.name);
    const emailError = validateEmail(formData.email);
    const serviceNumberError = validateServiceNumber(formData.serviceNumber);
    const currentPasswordError = validateCurrentPassword(formData.currentPassword, isChangingPassword);
    const newPasswordError = validateNewPassword(formData.newPassword);
    const confirmPasswordError = validateConfirmPassword(formData.confirmPassword, formData.newPassword);
    
    const newErrors = {
      name: nameError,
      email: emailError,
      serviceNumber: serviceNumberError,
      currentPassword: currentPasswordError,
      newPassword: newPasswordError,
      confirmPassword: confirmPasswordError
    };
    
    setErrors(newErrors);
    
    // Form is valid if there are no error messages
    return !Object.values(newErrors).some(error => error !== '');
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    try {
      const updateData = {
        name: formData.name,
        email: formData.email,
        serviceNumber: formData.serviceNumber
      };
      
      if (formData.newPassword) {
        updateData.currentPassword = formData.currentPassword;
        updateData.newPassword = formData.newPassword;
      }
      
      // Send the update request to the server
      const response = await api.put('/auth/updateprofile', updateData);
      
      if (response.data && response.data.success) {
        const updatedUser = response.data.data || {
          ...user,
          name: formData.name,
          email: formData.email,
        };
        
        setUser(updatedUser);
        
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        localStorage.setItem('userName', updatedUser.name);
        localStorage.setItem('userEmail', updatedUser.email);
        
        setSuccessMessage('Profile updated successfully');
        setIsEditing(false);
        
        setFormData({
          ...formData,
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        
        setFormTouched({
          name: false,
          email: false,
          serviceNumber: false,
          currentPassword: false,
          newPassword: false,
          confirmPassword: false
        });
        
        setTimeout(() => {
          setSuccessMessage('');
        }, 3000);
      } else {
        throw new Error(response.data?.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Update profile error:', error);
      setErrors({ 
        form: error.response?.data?.message || error.message || 'Failed to update profile. Please try again.' 
      });
    }
  };

  const handleDeleteAccount = async () => {
    try {
      const response = await api.delete('/auth/deleteaccount');
      
      if (response.data && response.data.success) {
  logout();
  navigate('/login', { state: { message: 'Your account has been deleted successfully.' } });
  window.location.reload();
      } else {
        throw new Error(response.data?.message || 'Failed to delete account');
      }
    } catch (error) {
      console.error('Delete account error:', error);
      setErrors({ 
        form: error.response?.data?.message || error.message || 'Failed to delete account. Please try again.' 
      });
      setIsDeleting(false);
    }
  };

  const getRoleDisplayName = () => {
    if (!user) return '';
    
    switch(user.role) {
      case 'logistics':
        return 'Logistics Officer';
      case 'quality':
        return 'Quality Officer';
      case 'security':
        return 'Security Officer';
      default:
        return 'User';
    }
  };

  if (!user) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="profile-container">
      <motion.div 
        className="profile-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="profile-header">
          <button 
            className="back-button"
            onClick={() => navigate('/')}
          >
            <FiArrowLeft /> Back to Dashboard
          </button>
          <h1>User Profile</h1>
        </div>
        
        {/* User Summary */}
        <div className="user-summary">
          <div className="user-avatar">
            <FiUser className="user-avatar-icon" />
            <span className="user-role-badge">{user.role}</span>
          </div>
          <div className="user-info">
            <h2>{user.name}</h2>
            <p className="user-email">{user.email}</p>
          </div>
          <div className="profile-actions">
            {!isEditing && (
              <button 
                className="edit-button" 
                onClick={() => setIsEditing(true)}
              >
                <FiEdit2 /> Edit Profile
              </button>
            )}
          </div>
        </div>
        
        {/* Success Message */}
        {successMessage && (
          <motion.div 
            className="success-message"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <FiCheckCircle /> {successMessage}
          </motion.div>
        )}
        
        {/* Form Errors */}
        {errors.form && (
          <motion.div 
            className="error-message"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <FiAlertCircle /> {errors.form}
          </motion.div>
        )}
        
        {/* Profile Form */}
        <form className="profile-form" onSubmit={handleSaveChanges}>
          <div className="form-section">
            <h3>Personal Information</h3>
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <div className="input-icon-wrapper">
                <FiUser className="input-icon" />
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  onBlur={() => handleBlur('name')}
                  disabled={!isEditing}
                  className={errors.name && formTouched.name ? 'error' : ''}
                />
              </div>
              {errors.name && formTouched.name && <span className="error-text">{errors.name}</span>}
            </div>
            
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <div className="input-icon-wrapper">
                <FiMail className="input-icon" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={() => handleBlur('email')}
                  disabled={!isEditing}
                  className={errors.email && formTouched.email ? 'error' : ''}
                />
              </div>
              {errors.email && formTouched.email && <span className="error-text">{errors.email}</span>}
            </div>
            
            <div className="form-group">
              <label htmlFor="serviceNumber">Service Number</label>
              <div className="input-icon-wrapper">
                <FiCreditCard className="input-icon" />
                <input
                  type="text"
                  id="serviceNumber"
                  name="serviceNumber"
                  value={formData.serviceNumber}
                  onChange={handleChange}
                  onBlur={() => handleBlur('serviceNumber')}
                  disabled={!isEditing}
                  className={errors.serviceNumber && formTouched.serviceNumber ? 'error' : ''}
                />
              </div>
              {errors.serviceNumber && formTouched.serviceNumber && <span className="error-text">{errors.serviceNumber}</span>}
            </div>
          </div>
          
          {/* Password Section */}
          {isEditing && (
            <div className="form-section">
              <h3>Change Password</h3>
              <p className="form-hint">Leave blank if you don't want to change your password</p>
              
              <div className="form-group">
                <label htmlFor="currentPassword">Current Password</label>
                <div className="input-icon-wrapper">
                  <FiLock className="input-icon" />
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    id="currentPassword"
                    name="currentPassword"
                    value={formData.currentPassword}
                    onChange={handleChange}
                    onBlur={() => handleBlur('currentPassword')}
                    className={errors.currentPassword && formTouched.currentPassword ? 'error' : ''}
                  />
                  <button 
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  >
                    {showCurrentPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
                {errors.currentPassword && formTouched.currentPassword && <span className="error-text">{errors.currentPassword}</span>}
              </div>
              
              <div className="form-group">
                <label htmlFor="newPassword">New Password</label>
                <div className="input-icon-wrapper">
                  <FiLock className="input-icon" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    id="newPassword"
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleChange}
                    onBlur={() => handleBlur('newPassword')}
                    className={errors.newPassword && formTouched.newPassword ? 'error' : ''}
                  />
                  <button 
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
                {errors.newPassword && formTouched.newPassword && <span className="error-text">{errors.newPassword}</span>}
                {!errors.newPassword && formData.newPassword && formTouched.newPassword && (
                  <div className="password-strength">
                    <div className={`strength-meter ${formData.newPassword.length >= 8 ? 'strong' : 'medium'}`}></div>
                    <span className="strength-text">
                      {formData.newPassword.length >= 8 ? 'Strong password' : 'Medium password'}
                    </span>
                  </div>
                )}
              </div>
              
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm New Password</label>
                <div className="input-icon-wrapper">
                  <FiLock className="input-icon" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={() => handleBlur('confirmPassword')}
                    className={errors.confirmPassword && formTouched.confirmPassword ? 'error' : ''}
                  />
                  <button 
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
                {errors.confirmPassword && formTouched.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
                {!errors.confirmPassword && formData.confirmPassword && formData.newPassword === formData.confirmPassword && formTouched.confirmPassword && (
                  <span className="success-text">Passwords match</span>
                )}
              </div>
            </div>
          )}
          
          {/* Form Actions */}
          {isEditing && (
            <div className="form-actions">
              <button 
                type="button" 
                className="cancel-button"
                onClick={() => {
                  setIsEditing(false);
                  setErrors({});
                  setFormTouched({
                    name: false,
                    email: false,
                    serviceNumber: false,
                    currentPassword: false,
                    newPassword: false,
                    confirmPassword: false
                  });
                  setFormData({
                    name: user.name || '',
                    email: user.email || '',
                    serviceNumber: user.serviceNumber || '',
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                  });
                }}
              >
                Cancel
              </button>
              <button type="submit" className="save-button">
                <FiSave /> Save Changes
              </button>
            </div>
          )}
        </form>
        
        {/* Delete Account Section */}
        <div className="danger-zone">
          <h3>Danger Zone</h3>
          <p>Once you delete your account, there is no going back. Please be certain.</p>
          
          {!isDeleting ? (
            <button 
              type="button" 
              className="delete-button"
              onClick={() => setIsDeleting(true)}
            >
              <FiUserX /> Delete Account
            </button>
          ) : (
            <div className="delete-confirmation">
              <p className="warning-text">Are you sure you want to delete your account? This action cannot be undone.</p>
              <div className="confirmation-buttons">
                <button 
                  type="button" 
                  className="cancel-delete"
                  onClick={() => setIsDeleting(false)}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="confirm-delete"
                  onClick={handleDeleteAccount}
                >
                  Yes, Delete My Account
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default UserProfile;
