const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  college: { type: String },
  branch: { type: String },
  graduationYear: { type: Number },
  targetCompanies: [String],
  leetcode: mongoose.Schema.Types.Mixed,
  plans: mongoose.Schema.Types.Mixed,
  practiceDone: [String],
  expiresAt: { type: Date, expires: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);