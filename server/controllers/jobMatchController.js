const Resume = require('../models/Resume');
const Analysis = require('../models/Analysis');
const { compareResumeToJobDescription } = require('../services/jobMatchService');
const { generateResumeAnalysis } = require('../services/aiService');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   POST /api/job-match
 * @desc    Compare a resume against a pasted job description
 * @body    { resumeId, jobDescription }
 * @access  Private
 */
const matchJobDescription = asyncHandler(async (req, res) => {
  const { resumeId, jobDescription } = req.body;

  const resume = await Resume.findOne({
    _id: resumeId,
    user: req.user._id,
  });

  if (!resume) {
    throw ApiError.notFound('Resume not found');
  }

  // Run the AI comparison
  const jobMatchResult = await compareResumeToJobDescription(
    resume.rawText,
    resume.extractedData.skills,
    jobDescription
  );

  // Find the most recent analysis for this resume to attach the job match to.
  // If none exists yet, generate a fresh base analysis first so the
  // job match result has a home (a resume must be analyzed before
  // being matched, conceptually — but we auto-generate it here for UX
  // so the user doesn't hit a dead end if they skip straight to Job Match).
  let analysis = await Analysis.findOne({ resume: resume._id }).sort({
    createdAt: -1,
  });

  if (!analysis) {
    const aiResult = await generateResumeAnalysis(resume.rawText, resume.extractedData);

    analysis = await Analysis.create({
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
  }

  analysis.jobMatches.push(jobMatchResult);
  await analysis.save();

  const savedMatch = analysis.jobMatches[analysis.jobMatches.length - 1];

  res.status(200).json(
    new ApiResponse(
      200,
      {
        jobMatch: savedMatch,
        analysisId: analysis._id,
      },
      'Job match analysis completed successfully'
    )
  );
});

/**
 * @route   GET /api/job-match/:resumeId
 * @desc    Get all previous job match results for a resume
 * @access  Private
 */
const getJobMatchHistory = asyncHandler(async (req, res) => {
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
    return res.status(200).json(
      new ApiResponse(200, { jobMatches: [] }, 'No job matches found')
    );
  }

  res.status(200).json(
    new ApiResponse(
      200,
      { jobMatches: analysis.jobMatches },
      'Job match history fetched successfully'
    )
  );
});

module.exports = { matchJobDescription, getJobMatchHistory };