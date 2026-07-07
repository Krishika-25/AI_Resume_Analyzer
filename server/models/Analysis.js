const mongoose = require('mongoose');

const jobMatchSchema = new mongoose.Schema(
  {
    jobDescription: {
      type: String,
      required: true,
    },
    matchPercentage: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    matchingSkills: [{ type: String, trim: true }],
    missingSkills: [{ type: String, trim: true }],
    suggestions: [{ type: String, trim: true }],
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
);

const analysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
      index: true,
    },

    // Core AI analysis
    atsScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    resumeCompleteness: {
      type: Number, // % of expected sections present (contact, skills, education, experience, etc.)
      min: 0,
      max: 100,
      required: true,
    },
    summary: {
      type: String,
      required: true,
    },
    strengths: [{ type: String, trim: true }],
    weaknesses: [{ type: String, trim: true }],
    missingSkills: [{ type: String, trim: true }],
    missingKeywords: [{ type: String, trim: true }],
    grammarSuggestions: [{ type: String, trim: true }],
    improvementTips: [{ type: String, trim: true }],
    suggestedJobRoles: [{ type: String, trim: true }],
    recommendedCertifications: [{ type: String, trim: true }],
    actionPlan: [{ type: String, trim: true }],

    // Skill distribution for pie/bar chart — category -> count
    skillDistribution: {
      type: Map,
      of: Number,
      default: {},
    },

    // Optional: job description comparisons run against this analysis's resume
    jobMatches: [jobMatchSchema],

    // Raw AI provider response kept for debugging/audit (not shown to user)
    rawAIResponse: {
      type: String,
      select: false,
    },

    aiModel: {
      type: String,
      default: 'gemini-1.5-flash',
    },
  },
  {
    timestamps: true,
  }
);

analysisSchema.index({ resume: 1, createdAt: -1 });

const Analysis = mongoose.model('Analysis', analysisSchema);

module.exports = Analysis;