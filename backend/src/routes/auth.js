const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { authValidation, validate } = require('../middleware/validation');
const {
  register,
  login,
  logout,
  refreshToken,
  getMe,
} = require('../controllers/authController');

// Public routes
router.post('/register', authValidation.register, register);
router.post('/login', authValidation.login, login);
router.post('/refresh', refreshToken);

// Protected routes
router.post('/logout', auth, logout);
router.get('/me', auth, getMe);

module.exports = router;
