const express = require('express');
const router = express.Router();

const { register, login, logout, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  registerValidationRules,
  loginValidationRules,
} = require('../utils/validators');

/**
 * @route   POST /api/auth/register
 * @access  Public
 */
router.post('/register', validate(registerValidationRules), register);

/**
 * @route   POST /api/auth/login
 * @access  Public
 */
router.post('/login', validate(loginValidationRules), login);

/**
 * @route   POST /api/auth/logout
 * @access  Private
 */
router.post('/logout', protect, logout);

/**
 * @route   GET /api/auth/me
 * @access  Private
 */
router.get('/me', protect, getMe);

module.exports = router;