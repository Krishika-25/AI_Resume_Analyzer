const Resume = require('../models/Resume');
const Analysis = require('../models/Analysis');
const { generateResumeAnalysis } = require('../services/aiService');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   POST /api/analysis/:resumeId
 * @desc    Run AI analysis on a resume and save the result
 * @access  Private
 */
const analyzeResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({
    _id: req.params.resumeId,
    user: req.user._id,
  });

  if (!resume) {
    throw ApiError.notFound('Resume not found');
  }

  if (resume.parseStatus !== 'completed') {
    throw ApiError.badRequest(
      'This resume was not parsed successfully and cannot be analyzed'
    );
  }

  const aiResult = await generateResumeAnalysis(resume.rawText, resume.extractedData);

  const analysis = await Analysis.create({
    user: req.user._id,
    resume: resume._id,
    atsScore: aiResult.atsScore,
    resumeCompleteness: aiResult.resumeCompleteness,
    summary: aiResult.summary,
    strengths: aiResult.strengths,
    weaknesses: aiResult.weaknesses,
    missingSkills: aiResult.missingSkills,
    missingKeywords: aiResult.missingKeywords,
    grammarSuggestions: aiResult.grammarSuggestions,
    improvementTips: aiResult.improvementTips,
    suggestedJobRoles: aiResult.suggestedJobRoles,
    recommendedCertifications: aiResult.recommendedCertifications,
    actionPlan: aiResult.actionPlan,
    skillDistribution: aiResult.skillDistribution,
    rawAIResponse: aiResult.rawAIResponse,
    aiModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  });

  // Strip rawAIResponse before sending to client (select: false means
  // it's already excluded by default on the returned doc from .create(),
  // but we explicitly build the response object for clarity/safety anyway)
  res.status(201).json(
    new ApiResponse(
      201,
      { analysis: formatAnalysisResponse(analysis) },
      'Resume analyzed successfully'
    )
  );
});

/**
 * @route   GET /api/analysis/:resumeId
 * @desc    Get the most recent analysis for a specific resume
 * @access  Private
 */
const getAnalysisByResumeId = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({
    _id: req.params.resumeId,
    user: req.user._id,
  });

  if (!resume) {
    throw ApiError.notFound('Resume not found');
  }

  const analysis = await Analysis.findOne({ resume: resume._id }).sort({
    createdAt: -1,
  });

  if (!analysis) {
    throw ApiError.notFound('No analysis found for this resume. Run analysis first.');
  }

  res.status(200).json(
    new ApiResponse(200, { analysis: formatAnalysisResponse(analysis) }, 'Analysis fetched successfully')
  );
});

/**
 * @route   GET /api/analysis
 * @desc    Get all analyses for the current user (dashboard overview/history)
 * @access  Private
 */
const getAllAnalyses = asyncHandler(async (req, res) => {
  const analyses = await Analysis.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('resume', 'originalFileName createdAt');

  res.status(200).json(
    new ApiResponse(
      200,
      {
        analyses: analyses.map(formatAnalysisResponse),
        count: analyses.length,
      },
      'Analyses fetched successfully'
    )
  );
});

/**
 * Formats an Analysis document for API responses.
 * skillDistribution is stored as a Mongoose Map — converted to a
 * plain object since Maps don't serialize cleanly to JSON by default.
 */
const formatAnalysisResponse = (analysis) => {
  return {
    id: analysis._id,
    resume: analysis.resume,
    atsScore: analysis.atsScore,
    resumeCompleteness: analysis.resumeCompleteness,
    summary: analysis.summary,
    strengths: analysis.strengths,
    weaknesses: analysis.weaknesses,
    missingSkills: analysis.missingSkills,
    missingKeywords: analysis.missingKeywords,
    grammarSuggestions: analysis.grammarSuggestions,
    improvementTips: analysis.improvementTips,
    suggestedJobRoles: analysis.suggestedJobRoles,
    recommendedCertifications: analysis.recommendedCertifications,
    actionPlan: analysis.actionPlan,
    skillDistribution: analysis.skillDistribution instanceof Map
      ? Object.fromEntries(analysis.skillDistribution)
      : analysis.skillDistribution,
    jobMatches: analysis.jobMatches,
    aiModel: analysis.aiModel,
    createdAt: analysis.createdAt,
  };
};

module.exports = {
  analyzeResume,
  getAnalysisByResumeId,
  getAllAnalyses,
  formatAnalysisResponse,
};