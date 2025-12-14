import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FiUser, FiLock, FiMail, FiUserCheck, FiAlertCircle,
  FiShield, FiClipboard, FiCheckCircle, FiPackage, FiCreditCard,
  FiEye, FiEyeOff
} from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import { login, register, sendOtpForSignup } from '../utils/authService';
import { showSuccess, showError, showInfo } from '../utils/notificationService';
import './Login.css';

function Login({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [serviceNumber, setServiceNumber] = useState('');
  const [userRole, setUserRole] = useState('logistics');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  
  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Validation states
  const [validationErrors, setValidationErrors] = useState({
    email: '',
    password: '',
    name: '',
    confirmPassword: '',
    serviceNumber: ''
  });
  const [formTouched, setFormTouched] = useState({
    email: false,
    password: false,
    name: false,
    confirmPassword: false,
    serviceNumber: false
  });
  
  // Validation functions
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      return 'Email is required';
    } else if (!emailRegex.test(email)) {
      return 'Please enter a valid email address';
    }
    return '';
  };

  const validatePassword = (password) => {
    if (!password) {
      return 'Password is required';
    } else if (password.length < 6) {
      return 'Password must be at least 6 characters long';
    }
    return '';
  };

  const validateName = (name) => {
    if (!name && !isLoginMode) {
      return 'Full name is required';
    } else if (name && name.length < 3 && !isLoginMode) {
      return 'Name must be at least 3 characters long';
    }
    return '';
  };

  const validateServiceNumber = (serviceNumber) => {
    if (!serviceNumber && !isLoginMode) {
      return 'Service number is required';
    }
    return '';
  };

  const validateConfirmPassword = (confirmPassword, password) => {
    if (!confirmPassword && !isLoginMode) {
      return 'Please confirm your password';
    } else if (confirmPassword !== password && !isLoginMode) {
      return 'Passwords do not match';
    }
    return '';
  };

  const handleBlur = (field) => {
    setFormTouched({
      ...formTouched,
      [field]: true
    });
    
    let newErrors = { ...validationErrors };
    
    switch (field) {
      case 'email':
        newErrors.email = validateEmail(email);
        break;
      case 'password':
        newErrors.password = validatePassword(password);
        break;
      case 'name':
        newErrors.name = validateName(name);
        break;
      case 'serviceNumber':
        newErrors.serviceNumber = validateServiceNumber(serviceNumber);
        break;
      case 'confirmPassword':
        newErrors.confirmPassword = validateConfirmPassword(confirmPassword, password);
        break;
      default:
        break;
    }
    
    setValidationErrors(newErrors);
  };

  // Validate form before submission
  const validateForm = () => {
    const newErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
      name: validateName(name),
      serviceNumber: validateServiceNumber(serviceNumber),
      confirmPassword: validateConfirmPassword(confirmPassword, password)
    };
    
    setValidationErrors(newErrors);
    setFormTouched({
      email: true,
      password: true,
      name: !isLoginMode,
      serviceNumber: !isLoginMode,
      confirmPassword: !isLoginMode
    });

    return !Object.values(newErrors).some(error => error !== '');
  };

  useEffect(() => {
    setValidationErrors({
      email: '',
      password: '',
      name: '',
      confirmPassword: '',
      serviceNumber: ''
    });
    setFormTouched({
      email: false,
      password: false,
      name: false,
      confirmPassword: false,
      serviceNumber: false
    });
    // Reset password visibility states when switching modes
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [isLoginMode]);
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!validateForm()) {
      return;
    }
    
    if (isLoginMode) {
      try {
        const user = await login(email, password);
        if (user) {
          console.log('Login successful:', user);
          localStorage.setItem('userRole', user.role);
          localStorage.setItem('userName', user.name);
          localStorage.setItem('userEmail', user.email);
          localStorage.removeItem('historyViewedThisSession');
          
          showSuccess(`Welcome back, ${user.name}!`);
          onLogin && onLogin(user.role);
          navigate('/');
        } else {
          setError('Invalid email or password');
          showError('Invalid email or password');
        }
      } catch (error) {
        setError(error.message || 'Login failed. Please try again.');
        showError(error.message || 'Login failed. Please try again.');
      }
    } else {
      try {
        const result = await register(email, name, password, userRole, serviceNumber, otpValue);
        if (result.success) {
          setSuccessMsg('Registration successful! You can now log in.');
          showSuccess('Registration successful! You can now log in.');
          setIsLoginMode(true);
          setName('');
          setConfirmPassword('');
          setServiceNumber('');
          setOtpRequested(false);
          setOtpValue('');
        } else {
          setError(result.message || 'Registration failed');
          showError(result.message || 'Registration failed');
        }
      } catch (error) {
        setError(error.message || 'Registration failed. Please try again.');
        showError(error.message || 'Registration failed. Please try again.');
      }
    }
  };

  // Role selection card component
  const RoleOption = ({ role, icon, label }) => (
    <div 
      className={`role-option ${userRole === role ? 'active' : ''}`}
      onClick={() => setUserRole(role)}
    >
      {icon}
      <span className="role-name">{label}</span>
    </div>
  );

  return (
    <div className="login-container">
      <motion.div 
        className="login-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Left sidebar with branding and features */}
        <div className="login-sidebar">
          <div className="sidebar-content">

            <img src='/icon.png' alt='KDU Logo' className='icon-logo' />
            <div className="sidebar-logo">

              

              <h2>LogiManage KDU</h2>
            </div>
            <p className="sidebar-tagline">
              KDU Logistics Management System
            </p>
            <div className="sidebar-features">
              <div className="sidebar-feature">
                <div className="sidebar-feature-icon">
                  <FiPackage />
                </div>
                <div className="sidebar-feature-text">
                  Track shipments in real-time
                </div>
              </div>
              <div className="sidebar-feature">
                <div className="sidebar-feature-icon">
                  <FiClipboard />
                </div>
                <div className="sidebar-feature-text">
                  Manage quality approval 
                </div>
              </div>
              <div className="sidebar-feature">
                <div className="sidebar-feature-icon">
                  <FiShield />
                </div>
                <div className="sidebar-feature-text">
                  Maintain security protocols
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right side with form */}
        <div className="form-container">
          <div className="login-header">
            <h1>{isLoginMode ? 'Welcome Back' : 'Create Account'}</h1>
            <p className="login-subtitle">
              {isLoginMode 
                ? 'Sign in to access your dashboard' 
                : 'Register for a new account'}
            </p>
          </div>

          <div className="auth-tabs">
            <button
              className={`tab-btn ${isLoginMode ? 'active' : ''}`} 
              onClick={() => {
                setIsLoginMode(true);
                setError('');
                setSuccessMsg('');
                setPassword('');
                setConfirmPassword('');
              }}
            >
              Login
            </button>
            <button 
              className={`tab-btn ${!isLoginMode ? 'active' : ''}`} 
              onClick={() => {
                setIsLoginMode(false);
                setError('');
                setSuccessMsg('');
                setPassword('');
                setConfirmPassword('');
                setServiceNumber('');
              }}
            >
              Sign Up
            </button>
          </div>
          
          {error && (
            <motion.div 
              className="error-message"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <FiAlertCircle /> {error}
            </motion.div>
          )}

          {successMsg && (
            <motion.div 
              className="success-message"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <FiUserCheck /> {successMsg}
            </motion.div>
          )}
          
          <form className="login-form" onSubmit={handleSubmit}>
            {/* Role Selection Cards - only shown for signup */}
            {!isLoginMode && (
              <>
                <label htmlFor="role">Select Your Role</label>
                <div className="role-select-container">
                  <RoleOption 
                    role="logistics"
                    icon={<FiPackage className="role-icon" />}
                    label="Logistics Officer" 
                  />
                  <RoleOption 
                    role="quality" 
                    icon={<FiCheckCircle className="role-icon" />} 
                    label="Quality Officer" 
                  />
                  <RoleOption 
                    role="security" 
                    icon={<FiShield className="role-icon" />} 
                    label="Security Officer" 
                  />
                </div>
              </>
            )}
            
            {/* shown only for signup */}
            {!isLoginMode && (
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <div className="input-icon-wrapper">
                  <FiUser className="input-icon" />
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => handleBlur('name')}
                    placeholder="Enter your full name"
                    required={!isLoginMode}
                    className={formTouched.name && validationErrors.name ? 'error' : ''}
                  />
                </div>
                {formTouched.name && validationErrors.name && (
                  <div className="validation-error">{validationErrors.name}</div>
                )}
              </div>
            )}
            
            {/* shown only for signup */}
            {!isLoginMode && (
              <div className="form-group">
                <label htmlFor="serviceNumber">Service Number</label>
                <div className="input-icon-wrapper">
                  <FiCreditCard className="input-icon" />
                  <input
                    type="text"
                    id="serviceNumber"
                    value={serviceNumber}
                    onChange={(e) => setServiceNumber(e.target.value)}
                    onBlur={() => handleBlur('serviceNumber')}
                    placeholder="Enter your service number"
                    required={!isLoginMode}
                    className={formTouched.serviceNumber && validationErrors.serviceNumber ? 'error' : ''}
                  />
                </div>
                {formTouched.serviceNumber && validationErrors.serviceNumber && (
                  <div className="validation-error">{validationErrors.serviceNumber}</div>
                )}
              </div>
            )}
         
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <div className="input-icon-wrapper">
                <FiMail className="input-icon" />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => handleBlur('email')}
                  placeholder="Enter your email"
                  required
                  className={formTouched.email && validationErrors.email ? 'error' : ''}
                />
              </div>
              {formTouched.email && validationErrors.email && (
                <div className="validation-error">{validationErrors.email}</div>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-icon-wrapper">
                <FiLock className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => handleBlur('password')}
                  placeholder="Enter your password"
                  required
                  className={formTouched.password && validationErrors.password ? 'error' : ''}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {formTouched.password && validationErrors.password && (
                <div className="validation-error">{validationErrors.password}</div>
              )}
            </div>

            {!isLoginMode && (
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <div className="input-icon-wrapper">
                  <FiLock className="input-icon" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onBlur={() => handleBlur('confirmPassword')}
                    placeholder="Confirm your password"
                    required={!isLoginMode}
                    className={formTouched.confirmPassword && validationErrors.confirmPassword ? 'error' : ''}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
                {formTouched.confirmPassword && validationErrors.confirmPassword && (
                  <div className="validation-error">{validationErrors.confirmPassword}</div>
                )}
              </div>
            )}

            {/* OTP Section for Signup */}
            {!isLoginMode && (
              <div className="otp-section">
                {!otpRequested ? (
                  <motion.button 
                    type="button"
                    className="request-otp-button"
                    disabled={
                      !name || 
                      !email || 
                      !serviceNumber || 
                      !password || 
                      !confirmPassword ||
                      validateEmail(email) ||
                      validateName(name) ||
                      validateServiceNumber(serviceNumber) ||
                      validatePassword(password) ||
                      validateConfirmPassword(confirmPassword, password)
                    }
                    onClick={async () => {
                      setError('');
                      setSuccessMsg('');
                      
                      // Validate all fields before requesting OTP
                      if (!name || !email || !serviceNumber || !password || !confirmPassword) {
                        setError('Please fill in all required fields first');
                        return;
                      }
                      
                      const emailError = validateEmail(email);
                      const nameError = validateName(name);
                      const serviceError = validateServiceNumber(serviceNumber);
                      const passwordError = validatePassword(password);
                      const confirmError = validateConfirmPassword(confirmPassword, password);
                      
                      if (emailError || nameError || serviceError || passwordError || confirmError) {
                        setError('Please fix all validation errors before requesting OTP');
                        return;
                      }
                      
                      try {
                        const resp = await sendOtpForSignup(email);
                        if (resp && resp.success) {
                          setOtpRequested(true);
                          setSuccessMsg(`OTP requested! Admin will provide it for ${email}`);
                          showInfo && showInfo('OTP sent to admin email. Please wait for the code.');
                        } else {
                          setError(resp.message || 'Unable to request OTP');
                        }
                      } catch (err) {
                        setError(err.message || 'Unable to request OTP');
                      }
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <FiUserCheck className="btn-icon" />
                    Request OTP from Admin
                  </motion.button>
                ) : (
                  <div className="otp-input-container">
                    <label htmlFor="otp" className="otp-label">Enter OTP from Admin</label>
                    <div className="input-icon-wrapper">
                      <FiUserCheck className="input-icon" />
                      <input
                        type="text"
                        id="otp"
                        value={otpValue}
                        onChange={(e) => setOtpValue(e.target.value)}
                        placeholder="Enter 6-digit OTP"
                        maxLength="6"
                        className="otp-input"
                        required
                      />
                    </div>
                    <button
                      type="button"
                      className="resend-otp-link"
                      onClick={async () => {
                        setError('');
                        try {
                          const resp = await sendOtpForSignup(email);
                          if (resp && resp.success) {
                            setSuccessMsg('OTP resent to admin email!');
                            showInfo && showInfo('New OTP sent to admin.');
                          }
                        } catch (err) {
                          setError(err.message || 'Unable to resend OTP');
                        }
                      }}
                    >
                      Resend OTP
                    </button>
                  </div>
                )}
              </div>
            )}

            <motion.button 
              type="submit" 
              className="login-btn"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {isLoginMode ? 'Sign In' : 'Create Account'}
            </motion.button>

            {isLoginMode && (
              <div className="forgot-password">
                <p>Forgot password? Please contact the IT team for assistance.</p>
              </div>
            )}

            <div className="login-footer">
              <p>&copy; {new Date().getFullYear()} LogiManage KDU</p>
              <p>For authorized personnel only • <span className="role-info">Three officer roles available</span></p>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default Login;