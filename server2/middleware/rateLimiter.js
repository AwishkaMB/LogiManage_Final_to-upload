const rateLimit = require('express-rate-limit');

// Limits based on IP
const limitByIP = (max, windowMs, message) => rateLimit({
  windowMs,
  max,
  standardHeaders: true,
  legacyHeaders: false,
  message
});

// Limits based on IP (simplified to avoid IPv6 issues)
const limitByIPAndEmail = (max, windowMs, message) => rateLimit({
  windowMs,
  max,
  standardHeaders: true,
  legacyHeaders: false,
  message
  // Removed custom keyGenerator to use default IP-based limiting
});

module.exports = {
  limitByIP,
  limitByIPAndEmail
};
