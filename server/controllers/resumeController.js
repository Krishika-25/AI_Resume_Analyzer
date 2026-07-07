const fs = require('fs');
const path = require('path');

const Resume = require('../models/Resume');
const Analysis = require('../models/Analysis');
const { extractTextFromPDF } = require('../services/pdfParserService');
const { extractStructuredData } = require('../services/resumeExtractorService');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   POST /api/resumes/upload
 * @desc    Upload a resume PDF, extract text + structured data, save it
 * @access  Private
 */
const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No resume file was uploaded. Please attach a PDF.');
  }

  const filePath = req.file.path;

  let resume;

  try {
    // Step 1: Extract raw text from the uploaded PDF
    const { text } = await extractTextFromPDF(filePath);

    // Step 2: Extract structured fields from the raw text
    const extractedData = extractStructuredData(text);

    // Step 3: Persist the resume document
    resume = await Resume.create({
      user: req.user._id,
      fileName: req.file.filename,
      originalFileName: req.file.originalname,
      filePath: filePath,
      fileSize: req.file.size,
      rawText: text,
      extractedData,
      parseStatus: 'completed',
    });
  } catch (error) {
    // Clean up the uploaded file if parsing/saving failed,
    // so we don't accumulate orphaned files on disk.
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    throw error;
  }

  res.status(201).json(
    new ApiResponse(
      201,
      { resume: formatResumeResponse(resume) },
      'Resume uploaded and parsed successfully'
    )
  );
});

/**
 * @route   GET /api/resumes
 * @desc    Get all resumes uploaded by the current user (history), most recent first
 * @access  Private
 */
const getAllResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .select('-rawText'); // exclude large raw text field from list view

  res.status(200).json(
    new ApiResponse(
      200,
      {
        resumes: resumes.map(formatResumeResponse),
        count: resumes.length,
      },
      'Resumes fetched successfully'
    )
  );
});

/**
 * @route   GET /api/resumes/:id
 * @desc    Get a single resume by ID (including raw text, for re-analysis)
 * @access  Private
 */
const getResumeById = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!resume) {
    throw ApiError.notFound('Resume not found');
  }

  // Include the most recent analysis for this resume, if one exists
  const latestAnalysis = await Analysis.findOne({ resume: resume._id })
    .sort({ createdAt: -1 });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        resume: formatResumeResponse(resume, true),
        latestAnalysis,
      },
      'Resume fetched successfully'
    )
  );
});

/**
 * @route   DELETE /api/resumes/:id
 * @desc    Delete a resume, its file from disk, and all associated analyses
 * @access  Private
 */
const deleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!resume) {
    throw ApiError.notFound('Resume not found');
  }

  // Remove the physical file from disk
  if (resume.filePath && fs.existsSync(resume.filePath)) {
    fs.unlinkSync(resume.filePath);
  }

  // Remove all analyses tied to this resume to avoid orphaned records
  await Analysis.deleteMany({ resume: resume._id });

  await Resume.deleteOne({ _id: resume._id });

  res.status(200).json(
    new ApiResponse(200, null, 'Resume deleted successfully')
  );
});

/**
 * Formats a Resume document for API responses.
 * @param {object} resume - Mongoose Resume document
 * @param {boolean} includeRawText - whether to include the full raw text (used for re-analysis on the detail page)
 */
const formatResumeResponse = (resume, includeRawText = false) => {
  const base = {
    id: resume._id,
    originalFileName: resume.originalFileName,
    fileSize: resume.fileSize,
    extractedData: resume.extractedData,
    parseStatus: resume.parseStatus,
    createdAt: resume.createdAt,
  };

  if (includeRawText) {
    base.rawText = resume.rawText;
  }

  return base;
};

module.exports = { uploadResume, getAllResumes, getResumeById, deleteResume };