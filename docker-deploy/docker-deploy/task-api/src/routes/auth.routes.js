const express = require('express');
const { signup, login, logout, me } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/signup', signup); // POST /api/auth/signup
router.post('/login', login); // POST /api/auth/login
router.post('/logout', logout); // POST /api/auth/logout
router.get('/me', protect, me); // GET  /api/auth/me (requires valid session)

module.exports = router;
