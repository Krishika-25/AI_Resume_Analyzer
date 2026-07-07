const { GoogleGenerativeAI } = require('@google/generative-ai');
const ApiError = require('../utils/ApiError');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Builds the prompt for comparing a resume against a job description.
 * Forces strict JSON output for reliable parsing.
 */
const buildJobMatchPrompt = (resumeText, extractedSkills, jobDescription) => {
  return `
You are an expert technical recruiter comparing a candidate's resume against a job description.

RESUME TEXT:
"""
${resumeText.substring(0, 6000)}
"""

CANDIDATE'S DETECTED SKILLS: ${extractedSkills.join(', ') || 'None detected'}

JOB DESCRIPTION:
"""
${jobDescription.substring(0, 4000)}
"""

Compare the resume against the job description and return your evaluation STRICTLY as a valid JSON object, no markdown formatting, no code fences, no extra text.

Return a JSON object with EXACTLY this structure:

{
  "matchPercentage": <integer 0-100, how well this resume matches the job description's requirements>,
  "matchingSkills": ["<skill from the resume that matches a requirement in the job description, up to 15>"],
  "missingSkills": ["<skill/requirement mentioned in the job description that is absent from the resume, up to 15>"],
  "suggestions": ["<specific, actionable suggestion to improve the resume's match for THIS job description, up to 6>"]
}

Rules:
- matchPercentage must be an integer between 0 and 100, based on how many key requirements from the job description are satisfied by the resume.
- Be strict and realistic — do not inflate the score. A resume with only 2 of 8 required skills should score low (under 40).
- matchingSkills and missingSkills must only contain strings, no nested objects.
- suggestions must be specific to gaps found between this resume and this job description, not generic resume advice.
- Return ONLY the JSON object.
`.trim();
};

/**
 * Strips markdown fences and parses the AI's JSON response.
 * Duplicated (small) logic from aiService.js kept local here
 * intentionally — job matching has a distinct schema/validation
 * shape and evolving it independently avoids coupling the two services.
 */
const parseJobMatchResponse = (rawText) => {
  let cleaned = rawText.trim();
  cleaned = cleaned.replace(/^```json\s*/i, '').replace(/^```\s*/i, '');
  cleaned = cleaned.replace(/```\s*$/i, '');

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');

  if (firstBrace === -1 || lastBrace === -1) {
    throw new ApiError(502, 'AI service returned an unparseable job match response');
  }

  cleaned = cleaned.substring(firstBrace, lastBrace + 1);

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    throw new ApiError(502, 'AI service returned malformed job match JSON');
  }
};

/**
 * Validates and normalizes the parsed job match result with safe defaults.
 */
const normalizeJobMatchResult = (parsed, jobDescription) => {
  const clampScore = (val) => {
    const num = Number(val);
    if (isNaN(num)) return 0;
    return Math.max(0, Math.min(100, Math.round(num)));
  };

  const toStringArray = (val, max) => {
    if (!Array.isArray(val)) return [];
    return val
      .filter((item) => typeof item === 'string' && item.trim().length > 0)
      .slice(0, max);
  };

  return {
    jobDescription,
    matchPercentage: clampScore(parsed.matchPercentage),
    matchingSkills: toStringArray(parsed.matchingSkills, 15),
    missingSkills: toStringArray(parsed.missingSkills, 15),
    suggestions: toStringArray(parsed.suggestions, 6),
  };
};

/**
 * Runs the resume-vs-job-description comparison via Gemini.
 *
 * @param {string} resumeText - Cleaned raw resume text
 * @param {string[]} extractedSkills - Skills detected during parsing
 * @param {string} jobDescription - Raw job description pasted by the user
 * @returns {Promise<object>} Normalized job match result
 */
const compareResumeToJobDescription = async (resumeText, extractedSkills, jobDescription) => {
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1536,
      },
    });

    const prompt = buildJobMatchPrompt(resumeText, extractedSkills, jobDescription);
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    const parsed = parseJobMatchResponse(responseText);
    return normalizeJobMatchResult(parsed, jobDescription);
  } catch (error) {
    if (error instanceof ApiError) throw error;

    console.error('Gemini API error (job match):', error.message);
    throw new ApiError(
      502,
      'Job match analysis service is temporarily unavailable. Please try again shortly.'
    );
  }
};

module.exports = { compareResumeToJobDescription };