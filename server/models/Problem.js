const mongoose = require('mongoose');

const ProblemSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, trim: true, required: true },
  link: { type: String, trim: true, validate: value => {
    if (!value) return true;
    try { return ['http:', 'https:'].includes(new URL(value).protocol); }
    catch { return false; }
  } },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
  topic: { type: String, trim: true, required: true }, // Array, Tree, DP, Graph, etc.
  status: { type: String, enum: ['Todo', 'Attempted', 'Solved'], default: 'Todo' },
  notes: { type: String },
  expiresAt: { type: Date, expires: 0 },
  createdAt: { type: Date, default: Date.now }
});

ProblemSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Problem', ProblemSchema);