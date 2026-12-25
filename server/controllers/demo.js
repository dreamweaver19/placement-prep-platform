const { randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Problem = require('../models/Problem');
const Interview = require('../models/InterviewSession');
const Scan = require('../models/ResumeAnalysis');

module.exports = async function demo(req, res) {
  const expiresAt = new Date(Date.now() + 3600000);
  const user = await User.create({
    name: 'Alex Patel', email: randomUUID() + '@demo.invalid', password: '!',
    college: 'Demo University', branch: 'CSE', graduationYear: 2027,
    targetCompanies: ['TCS', 'Amazon', 'Microsoft'], expiresAt,
  });
  const owner = { user: user._id, expiresAt };
  await Promise.all([
    Problem.insertMany([
      ['Two Sum', 'Array', 'Easy', 'Solved'],
      ['Valid Parentheses', 'Stack', 'Easy', 'Solved'],
      ['Maximum Subarray', 'Array', 'Medium', 'Attempted'],
      ['Number of Islands', 'Graph', 'Medium', 'Todo'],
      ['Climbing Stairs', 'DP', 'Easy', 'Solved'],
    ].map(([title, topic, difficulty, status]) => ({ ...owner, title, topic, difficulty, status }))),
    Interview.insertMany([5, 7, 8].map((overallScore, i) => ({
      ...owner, company: user.targetCompanies[i], role: 'SDE', difficulty: 'Medium',
      overallScore, completedAt: new Date(Date.now() - (3 - i) * 86400000),
      overallFeedback: 'Sample session. Explain complexity and test edge cases.',
    }))),
    Scan.create({
      ...owner, role: 'Backend Developer', company: 'Sample', atsScore: 78,
      skillsMatched: ['Node.js', 'SQL'], skillsMissing: ['Docker'],
      feedback: 'Sample scan. Include the impact of your work and how you measured it.',
      bulletPointRewrites: [{ original: 'Improved API speed.', recommended: 'Reduced median latency from 200 ms to 120 ms by indexing search fields.', reason: 'Quantifies impact and explains the method.' }],
    }),
  ]);
  const token = jwt.sign({ user: { id: user.id, expiresAt }, exp: Math.floor(expiresAt.getTime() / 1000) }, process.env.JWT_SECRET);
  const { name, email, college, branch, graduationYear, targetCompanies } = user;
  res.status(201).json({ token, user: { id: user.id, name, email, college, branch, graduationYear, targetCompanies, expiresAt, demo: true } });
};
