const express = require('express');
const router = express.Router();

const {
  matchJobDescription,
  getJobMatchHistory,
} = require('../controllers/jobMatchController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { jobMatchValidationRules } = require('../utils/validators');

/**
 * @route   POST /api/job-match
 * @desc    Compare a resume against a pasted job description
 * @access  Private
 */
router.post(
  '/',
  protect,
  validate(jobMatchValidationRules),
  matchJobDescription
);

/**
 * @route   GET /api/job-match/:resumeId
 * @desc    Get job match history for a resume
 * @access  Private
 */
router.get('/:resumeId', protect, getJobMatchHistory);

module.exports = router;