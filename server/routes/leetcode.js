const router = require('express').Router();
const User = require('../models/User');
const leetcode = require('../utils/leetcode');
const limits = require('../middleware/limits');
router.use(require('../middleware/authMiddleware'));

router.get('/', async (req, res) => {
  const user = await User.findById(req.user.id).select('leetcode').lean();
  res.json(user?.leetcode || null);
});

router.post('/', limits.sync, async (req, res) => {
  const username = req.body?.username;
  if (typeof username !== 'string' || !/^[a-zA-Z0-9_-]{1,40}$/.test(username)) {
    return res.status(400).json({ msg: 'Enter just your public LeetCode username.' });
  }
  const user = await User.findById(req.user.id).select('leetcode').lean();
  const prior = user?.leetcode;
  if (prior?.username.toLowerCase() === username.toLowerCase() && Date.now() - prior.syncedAt < 60000) {
    return res.json(prior);
  }
  let profile;
  try {
    profile = await leetcode.readProfile(username);
  } catch {
    return res.status(503).json({ msg: 'LeetCode is unavailable. Your saved data is unchanged. Try again later.' });
  }
  if (!profile) return res.status(404).json({ msg: 'Public LeetCode profile not found. Check your username.' });
  await User.updateOne({ _id: req.user.id }, { $set: { leetcode: profile } });
  res.json(profile);
});

router.delete('/', async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $unset: { leetcode: 1 } });
  res.json({ disconnected: true });
});

module.exports = router;
