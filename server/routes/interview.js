const express = require('express');
const { ai } = require('../middleware/limits');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const {
  generateQuestions, evaluateAnswer,
  saveSession, getSessions, getSession
} = require('../controllers/interviewController');

router.post('/generate', auth, ...ai, generateQuestions);
router.post('/evaluate', auth, ...ai, evaluateAnswer);
router.post('/save', auth, ...ai, saveSession);
router.get('/sessions', auth, getSessions);
router.get('/sessions/:id', auth, getSession);

module.exports = router;
