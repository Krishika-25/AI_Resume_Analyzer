const { body } = require('express-validator');

/**
 * Validation rules for user registration.
 */
const registerValidationRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];

/**
 * Validation rules for user login.
 */
const loginValidationRules = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password').notEmpty().withMessage('Password is required'),
];

/**
 * Validation rules for job description submission (Job Match feature).
 */
const jobMatchValidationRules = [
  body('jobDescription')
    .trim()
    .notEmpty()
    .withMessage('Job description is required')
    .isLength({ min: 50 })
    .withMessage('Job description must be at least 50 characters long')
    .isLength({ max: 10000 })
    .withMessage('Job description cannot exceed 10000 characters'),

  body('resumeId')
    .trim()
    .notEmpty()
    .withMessage('Resume ID is required')
    .isMongoId()
    .withMessage('Invalid resume ID format'),
];

module.exports = {
  registerValidationRules,
  loginValidationRules,
  jobMatchValidationRules,
};