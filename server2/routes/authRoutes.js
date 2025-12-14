const express = require('express');
const router = express.Router();
const { 
  register, 
  login, 
  getMe, 
  forgotPassword, 
  resetPassword,
  updateProfile,
  deleteAccount,
  sendOtp,
  verifyOtp
} = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { limitByIPAndEmail } = require('../middleware/rateLimiter');

router.post('/register', register);
router.post('/login', login);
router.post('/send-otp', limitByIPAndEmail(5, 15 * 60 * 1000, 'Too many OTP requests, please try later'), sendOtp);
router.post('/verify-otp', limitByIPAndEmail(10, 15 * 60 * 1000, 'Too many attempts, please try later'), verifyOtp);
router.get('/me', authenticate, getMe);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:resettoken', resetPassword);
router.put('/updateprofile', authenticate, updateProfile);
router.delete('/deleteaccount', authenticate, deleteAccount);

module.exports = router;
