const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (userId) =>
  jwt.sign({ user: { id: userId } }, process.env.JWT_SECRET, { expiresIn: '7d' });

const toSafeUser = (user) => ({
  id: user.id,
  demo: Boolean(user.expiresAt),
  name: user.name,
  email: user.email,
  college: user.college,
  branch: user.branch,
  graduationYear: user.graduationYear,
  targetCompanies: user.targetCompanies || []
});

exports.register = async (req, res) => {
  const { name, password, college, branch, graduationYear } = req.body;
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (typeof name !== 'string' || !name.trim() || !/^\S+@\S+\.\S+$/.test(email) ||
      typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ msg: 'Enter a name, valid email and password of at least 8 characters (max 72 bytes).' });
  }
  try {
    let user = await User.findOne({ email }).collation({ locale: 'en', strength: 2 });
    if (user) return res.status(400).json({ msg: 'User already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    user = new User({ name, email, password: hashed, college, branch, graduationYear });
    await user.save();

    res.status(201).json({ token: generateToken(user.id), user: toSafeUser(user) });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.login = async (req, res) => {
  const { password } = req.body;
  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  if (!email || typeof password !== 'string') return res.status(400).json({ msg: 'Invalid credentials' });
  try {
    const user = await User.findOne({ email }) ||
      await User.findOne({ email }).collation({ locale: 'en', strength: 2 });
    if (!user || user.expiresAt) return res.status(400).json({ msg: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

    res.json({ token: generateToken(user.id), user: toSafeUser(user) });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ msg: 'User not found' });
    res.json(toSafeUser(user));
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.updateProfile = async (req, res) => {
  const { name, college, branch, graduationYear, targetCompanies } = req.body;
  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    return res.status(400).json({ msg: 'Enter your full name.' });
  }
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, college, branch, graduationYear, targetCompanies },
      { returnDocument: 'after' }
    ).select('-password');
    if (!user) return res.status(404).json({ msg: 'User not found' });
    res.json(toSafeUser(user));
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};
