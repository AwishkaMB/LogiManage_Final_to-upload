const mongoose = require('mongoose');

const AttemptSchema = new mongoose.Schema({
  email: { type: String, lowercase: true, index: true },
  ip: { type: String, index: true },
  type: { type: String, enum: ['send', 'verify'], required: true },
  success: { type: Boolean, required: true },
  message: { type: String },
  createdAt: { type: Date, default: Date.now, index: true }
});

// Keep logs for 30 days
AttemptSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = mongoose.model('Attempt', AttemptSchema);
