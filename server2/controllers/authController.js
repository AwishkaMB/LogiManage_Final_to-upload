const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const OTP = require('../models/OTP');
const Attempt = require('../models/Attempt');
const { sendOtpEmail } = require('../utils/email');

// Helper function to create JWT token
const createToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
};

// Helper function to send token response
const sendTokenResponse = (user, statusCode, res) => {
  // Create token
  const token = createToken(user._id);

  // Remove password from response
  user.password = undefined;

  res.status(statusCode).json({
    success: true,
    token,
    user
  });
};

exports.register = async (req, res) => {
  try {
    const { name, email, password, role, serviceNumber, otp } = req.body;

    // Require OTP to create account. Frontend should call /send-otp first which sends OTP to admin.
    if (!otp) {
      return res.status(400).json({ success: false, message: 'OTP is required. Please request an OTP before registering.' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // Verify OTP
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const record = await OTP.findOne({ email, otpHash, expiresAt: { $gt: new Date() } });
    if (!record) {
      await Attempt.create({ email, ip: req.ip, type: 'verify', success: false, message: 'Invalid or expired OTP at registration' });
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // OTP valid — remove it and create the user (mark verified)
    await OTP.deleteMany({ email });

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'logistics',
      serviceNumber,
      isVerified: true
    });

    await Attempt.create({ email, ip: req.ip, type: 'verify', success: true, message: 'User registered after OTP verification' });

    // Return user without token (optionally issue token immediately)
    user.password = undefined;
    res.status(201).json({ success: true, user, message: 'User created and verified.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Endpoint: send OTP explicitly (resend)
exports.sendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

    // For signup OTPs we allow requesting OTP even if the user does not yet exist. If user exists, still allow (for re-registration) but block if needed.
    const OTP_LENGTH = 6;
    const OTP_EXPIRE_MINUTES = 5;
    const otp = crypto.randomInt(Math.pow(10, OTP_LENGTH - 1), Math.pow(10, OTP_LENGTH)).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const expiresAt = new Date(Date.now() + OTP_EXPIRE_MINUTES * 60 * 1000);

    await OTP.create({ email, otpHash, expiresAt });

    // Send OTP only to admin email (include applicant email in the message)
    const adminEmail = process.env.ADMIN_EMAIL || 'kkgamb215@gmail.com';
    await sendOtpEmail({ to: adminEmail, otp, expiresAt, applicantEmail: email, purpose: 'signup' });

    await Attempt.create({ email, ip: req.ip, type: 'send', success: true, message: 'OTP generated and sent to admin' });

    res.status(200).json({ success: true, message: 'OTP requested. The OTP has been sent to the admin for approval.' });
  } catch (err) {
    await Attempt.create({ email: req.body && req.body.email, ip: req.ip, type: 'send', success: false, message: err.message });
    res.status(500).json({ success: false, message: err.message });
  }
};

// Endpoint: verify OTP
exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required' });

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    // Find a matching OTP that hasn't expired
    const record = await OTP.findOne({ email, otpHash, expiresAt: { $gt: new Date() } });
    if (!record) {
      await Attempt.create({ email, ip: req.ip, type: 'verify', success: false, message: 'Invalid or expired OTP' });
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Invalidate OTP by deleting the record
    await OTP.deleteMany({ email });

    // If user exists, mark verified. This endpoint can also be used to verify an already-created user.
    const user = await User.findOne({ email });
    if (user) {
      user.isVerified = true;
      await user.save();
    }

    await Attempt.create({ email, ip: req.ip, type: 'verify', success: true, message: 'OTP verified' });

    res.status(200).json({ success: true, message: 'OTP verified' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email and password are provided
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Check if user exists
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if user is verified
    if (!user.isVerified) {
      return res.status(403).json({ success: false, message: 'Email not verified. Please verify your email before logging in.' });
    }

    // Check if password matches
    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'No user found with that email' });
    }
    
    // Get reset token
    const resetToken = user.getResetPasswordToken();
    
    await user.save({ validateBeforeSave: false });
    
    res.status(200).json({
      success: true,
      resetToken,
      message: 'Password reset token generated. In a real app, this would be sent via email.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    // Get hashed token
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');
    
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    }
    
    // Set new password
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    
    await user.save();
    
    sendTokenResponse(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, email, phone, serviceNumber, currentPassword, newPassword } = req.body;
    
    // Get user
    const user = await User.findById(req.user.id).select('+password');
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // If updating email, check if the new email is already taken
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
      user.email = email;
    }
    
    // Update basic profile fields
    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (serviceNumber !== undefined) user.serviceNumber = serviceNumber;
    
    // If user wants to change password
    if (newPassword) {
      // Verify current password
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Current password is required to set a new password' });
      }
      
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Current password is incorrect' });
      }
      
      // Set new password
      user.password = newPassword;
    }
    
    // Save user
    await user.save();
    
    // Return updated user
    const updatedUser = await User.findById(req.user.id);
    
    res.status(200).json({
      success: true,
      data: updatedUser,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteAccount = async (req, res) => {
  try {
    // Get user
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Delete user
    await User.findByIdAndDelete(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
