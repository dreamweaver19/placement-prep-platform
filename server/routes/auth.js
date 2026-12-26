const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const { register, login, getProfile, updateProfile } = require('../controllers/authController');

router.post('/demo', require('../middleware/limits').demo, require('../controllers/demo'));
router.post('/register', require('../middleware/limits').signup, register);
router.post('/login', require('../middleware/limits').signin, login);
router.get('/profile', auth, getProfile);
router.put('/profile', auth, updateProfile);

module.exports = router;