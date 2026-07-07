const express = require('express');
const router = express.Router();

const {
  uploadResume,
  getAllResumes,
  getResumeById,
  deleteResume,
} = require('../controllers/resumeController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

/**
 * @route   POST /api/resumes/upload
 * @access  Private
 * @note    protect MUST run before upload — the Multer filename
 *          generator depends on req.user.id being set.
 */
router.post('/upload', protect, upload.single('resume'), uploadResume);

/**
 * @route   GET /api/resumes
 * @access  Private
 */
router.get('/', protect, getAllResumes);

/**
 * @route   GET /api/resumes/:id
 * @access  Private
 */
router.get('/:id', protect, getResumeById);

/**
 * @route   DELETE /api/resumes/:id
 * @access  Private
 */
router.delete('/:id', protect, deleteResume);

module.exports = router;