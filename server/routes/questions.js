const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const { getQuestions, addQuestion, upvoteQuestion, getCompanies } = require('../controllers/questionController');

router.get('/companies', auth, getCompanies);
router.get('/', auth, getQuestions);
function member(req, res, next) {
  if (req.user.expiresAt) return res.status(403).json({ msg: 'Create an account to vote or contribute.' });
  next();
}
router.post('/', auth, member, addQuestion);
router.put('/:id/upvote', auth, member, upvoteQuestion);

module.exports = router;