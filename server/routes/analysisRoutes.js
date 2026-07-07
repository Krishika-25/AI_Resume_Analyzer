const express = require('express');
const router = express.Router();

const {
  analyzeResume,
  getAnalysisByResumeId,
  getAllAnalyses,
} = require('../controllers/analysisController');
const { protect } = require('../middleware/auth');

/**
 * @route   GET /api/analysis
 * @desc    Get all analyses for the current user
 * @access  Private
 * @note    Registered before /:resumeId so Express doesn't treat
 *          "/" ambiguously — kept explicit here for clarity even
 *          though Express would resolve this correctly either way.
 */
router.get('/', protect, getAllAnalyses);

/**
 * @route   POST /api/analysis/:resumeId
 * @desc    Run AI analysis on a resume
 * @access  Private
 */
router.post('/:resumeId', protect, analyzeResume);

/**
 * @route   GET /api/analysis/:resumeId
 * @desc    Get the most recent analysis for a resume
 * @access  Private
 */
router.get('/:resumeId', protect, getAnalysisByResumeId);

module.exports = router;