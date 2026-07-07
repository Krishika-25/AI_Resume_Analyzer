const { GoogleGenerativeAI } = require('@google/generative-ai');
const ApiError = require('../utils/ApiError');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * ============================================================
 * WHY THIS FILE IS SPLIT INTO GROUPED CALLS
 * ============================================================
 * The original implementation asked Gemini for 13 fields in a single
 * JSON object. Because the model streams tokens until it either
 * finishes or hits maxOutputTokens, a single large structured response
 * is the worst case for truncation — one long array (e.g. a verbose
 * "grammarSuggestions" entry) can push the whole payload past the
 * token budget and leave the JSON object unterminated.
 *
 * Splitting the request into several small, focused calls means:
 *  - each individual response is short enough to reliably complete
 *  - a failure in one group (e.g. "gaps") does not take down the
 *    entire analysis — the other groups still return normally
 *  - calls run concurrently via Promise.allSettled, so total latency
 *    stays close to a single call rather than 4x
 *  - each group's expected JSON schema is tiny, which also improves
 *    the MODEL's own reliability at following the schema
 */

const MODEL_NAME = () => process.env.GEMINI_MODEL || 'gemini-1.5-flash';

// ------------------------------------------------------------------
// JSON extraction + auto-repair
// ------------------------------------------------------------------

/**
 * Strips markdown code fences that Gemini sometimes adds despite
 * instructions not to, and isolates the outermost { ... } block.
 */
const extractJsonCandidate = (rawText) => {
  let cleaned = rawText.trim();
  cleaned = cleaned.replace(/^```json\s*/i, '').replace(/^```\s*/i, '');
  cleaned = cleaned.replace(/```\s*$/i, '');

  const firstBrace = cleaned.indexOf('{');
  if (firstBrace === -1) return null;

  // Use the LAST '}' in the string as a best-effort end marker.
  // If the response was truncated mid-object, there may be no
  // matching closing brace at all — autoCloseJson handles that case.
  const lastBrace = cleaned.lastIndexOf('}');
  if (lastBrace === -1 || lastBrace < firstBrace) {
    return cleaned.substring(firstBrace);
  }

  return cleaned.substring(firstBrace, lastBrace + 1);
};

/**
 * Best-effort recovery for truncated JSON. Walks the string tracking
 * open braces/brackets and open string state (respecting escape
 * sequences), then appends whatever closing characters are needed to
 * make it structurally valid. This cannot recover data that was never
 * generated, but it reliably turns "the tail got cut off" into
 * parseable JSON instead of a hard failure — which is the dominant
 * failure mode observed with large prompts.
 */
const autoCloseJson = (str) => {
  const stack = [];
  let inString = false;
  let escapeNext = false;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (inString) {
      if (escapeNext) {
        escapeNext = false;
      } else if (char === '\\') {
        escapeNext = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
    } else if (char === '{' || char === '[') {
      stack.push(char);
    } else if (char === '}') {
      if (stack[stack.length - 1] === '{') stack.pop();
    } else if (char === ']') {
      if (stack[stack.length - 1] === '[') stack.pop();
    }
  }

  let result = str;

  // Close an unterminated string literal first
  if (inString) {
    result += '"';
  }

  // Drop a dangling trailing comma before closing (e.g. `"a", `)
  result = result.replace(/,\s*$/, '');

  // Close any remaining open braces/brackets, innermost first
  while (stack.length) {
    const opener = stack.pop();
    result += opener === '{' ? '}' : ']';
  }

  return result;
};

/**
 * Parses a raw Gemini response into a JS object, attempting a direct
 * parse first, then falling back to auto-repair for truncated output.
 * Returns null (never throws) so callers can apply per-group fallback
 * defaults instead of failing the entire analysis.
 */
const safeParseJson = (rawText) => {
  const candidate = extractJsonCandidate(rawText);
  if (!candidate) return null;

  try {
    return JSON.parse(candidate);
  } catch (err) {
    // Truncation recovery
    try {
      const repaired = autoCloseJson(candidate);
      return JSON.parse(repaired);
    } catch (err2) {
      return null;
    }
  }
};

// ------------------------------------------------------------------
// Normalization helpers (unchanged behavior from the original file)
// ------------------------------------------------------------------

const clampScore = (val, fallback = 50) => {
  const num = Number(val);
  if (isNaN(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
};

const toStringArray = (val, max = 10) => {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, max);
};

const toNumberMap = (val) => {
  if (!val || typeof val !== 'object') return {};
  const result = {};
  for (const [key, value] of Object.entries(val)) {
    const num = Number(value);
    if (!isNaN(num) && typeof key === 'string') {
      result[key] = Math.max(0, Math.round(num));
    }
  }
  return result;
};

// ------------------------------------------------------------------
// Prompt groups — each asks for a small, focused slice of the schema
// ------------------------------------------------------------------

const truncate = (text, max) => text.substring(0, max);

const GROUPS = [
  {
    key: 'core',
    maxOutputTokens: 500,
    buildPrompt: (resumeText, skills) => `
You are an expert ATS reviewer. Analyze this resume and return ONLY a valid JSON object, no markdown, no code fences, no extra text.

RESUME:
"""
${truncate(resumeText, 6000)}
"""

DETECTED SKILLS: ${skills.join(', ') || 'None detected'}

Return EXACTLY this JSON structure:
{
  "atsScore": <integer 0-100>,
  "resumeCompleteness": <integer 0-100, based on presence of contact info, summary, skills, education, experience, projects>,
  "summary": "<3-4 sentence professional summary of the candidate>",
  "skillDistribution": {"<category e.g. Frontend/Backend/Database/DevOps/Soft Skills>": <count as integer>}
}

Rules: skillDistribution must have at least 2 categories. Be honest — a weak resume should score low. Return ONLY the JSON object.
`.trim(),
    parseIntoResult: (parsed, result) => {
      result.atsScore = clampScore(parsed?.atsScore, 50);
      result.resumeCompleteness = clampScore(parsed?.resumeCompleteness, 50);
      result.summary =
        typeof parsed?.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : 'Unable to generate a summary for this resume.';
      result.skillDistribution = toNumberMap(parsed?.skillDistribution);
    },
    applyFallback: (result) => {
      result.atsScore = result.atsScore ?? 50;
      result.resumeCompleteness = result.resumeCompleteness ?? 50;
      result.summary = result.summary ?? 'Summary temporarily unavailable — please re-run analysis.';
      result.skillDistribution = result.skillDistribution ?? {};
    },
  },

  {
    key: 'feedback',
    maxOutputTokens: 500,
    buildPrompt: (resumeText) => `
You are an expert resume reviewer. Analyze this resume and return ONLY a valid JSON object, no markdown, no code fences, no extra text.

RESUME:
"""
${truncate(resumeText, 6000)}
"""

Return EXACTLY this JSON structure:
{
  "strengths": ["<specific strength referencing actual resume content>", "up to 5"],
  "weaknesses": ["<specific weakness>", "up to 5"],
  "grammarSuggestions": ["<specific grammar/phrasing issue found in the text>", "up to 6"]
}

Keep each string concise (under 20 words) so the response stays short. Return ONLY the JSON object.
`.trim(),
    parseIntoResult: (parsed, result) => {
      result.strengths = toStringArray(parsed?.strengths, 5);
      result.weaknesses = toStringArray(parsed?.weaknesses, 5);
      result.grammarSuggestions = toStringArray(parsed?.grammarSuggestions, 6);
    },
    applyFallback: (result) => {
      result.strengths = result.strengths ?? [];
      result.weaknesses = result.weaknesses ?? [];
      result.grammarSuggestions = result.grammarSuggestions ?? [];
    },
  },

  {
    key: 'gaps',
    maxOutputTokens: 500,
    buildPrompt: (resumeText, skills) => `
You are an expert technical recruiter. Analyze this resume and return ONLY a valid JSON object, no markdown, no code fences, no extra text.

RESUME:
"""
${truncate(resumeText, 6000)}
"""

DETECTED SKILLS: ${skills.join(', ') || 'None detected'}

Return EXACTLY this JSON structure:
{
  "missingSkills": ["<skill the candidate should learn based on their field>", "up to 8"],
  "missingKeywords": ["<important ATS keyword missing for their target role>", "up to 8"],
  "suggestedJobRoles": ["<job title this candidate is suited for>", "up to 5"],
  "recommendedCertifications": ["<relevant certification name>", "up to 5"]
}

Keep each string short (a skill name, keyword, job title, or certification name — not a sentence). Return ONLY the JSON object.
`.trim(),
    parseIntoResult: (parsed, result) => {
      result.missingSkills = toStringArray(parsed?.missingSkills, 8);
      result.missingKeywords = toStringArray(parsed?.missingKeywords, 8);
      result.suggestedJobRoles = toStringArray(parsed?.suggestedJobRoles, 5);
      result.recommendedCertifications = toStringArray(parsed?.recommendedCertifications, 5);
    },
    applyFallback: (result) => {
      result.missingSkills = result.missingSkills ?? [];
      result.missingKeywords = result.missingKeywords ?? [];
      result.suggestedJobRoles = result.suggestedJobRoles ?? [];
      result.recommendedCertifications = result.recommendedCertifications ?? [];
    },
  },

  {
    key: 'plan',
    maxOutputTokens: 400,
    buildPrompt: (resumeText) => `
You are an expert career coach. Analyze this resume and return ONLY a valid JSON object, no markdown, no code fences, no extra text.

RESUME:
"""
${truncate(resumeText, 6000)}
"""

Return EXACTLY this JSON structure:
{
  "improvementTips": ["<actionable tip to improve the resume>", "up to 6"],
  "actionPlan": ["<concrete next step, ordered by priority>", "up to 5"]
}

Keep each string concise (under 20 words). Return ONLY the JSON object.
`.trim(),
    parseIntoResult: (parsed, result) => {
      result.improvementTips = toStringArray(parsed?.improvementTips, 6);
      result.actionPlan = toStringArray(parsed?.actionPlan, 5);
    },
    applyFallback: (result) => {
      result.improvementTips = result.improvementTips ?? [];
      result.actionPlan = result.actionPlan ?? [];
    },
  },
];

// ------------------------------------------------------------------
// Single-group execution with retry
// ------------------------------------------------------------------

/**
 * Runs one prompt group against Gemini. Retries once (with a
 * stricter "return ONLY valid JSON" reminder appended) if the first
 * attempt fails to parse — cheap insurance since each group is small
 * and the retry cost is low compared to retrying the whole analysis.
 */
const runGroup = async (group, resumeText, skills) => {
  const model = genAI.getGenerativeModel({
    model: MODEL_NAME(),
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: group.maxOutputTokens,
    },
  });

  const basePrompt = group.buildPrompt(resumeText, skills);

  for (let attempt = 1; attempt <= 2; attempt++) {
    const prompt =
      attempt === 1
        ? basePrompt
        : `${basePrompt}\n\nIMPORTANT: Your previous response was not valid JSON. Return ONLY the raw JSON object with no markdown formatting, no commentary, and ensure all strings and braces are properly closed.`;

    try {
      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const parsed = safeParseJson(responseText);

      if (parsed) {
        return { key: group.key, parsed, rawText: responseText, success: true };
      }
      // fall through to retry
    } catch (err) {
      if (attempt === 2) {
        console.error(`Gemini API error (group: ${group.key}):`, err.message);
      }
    }
  }

  return { key: group.key, parsed: null, rawText: '', success: false };
};

// ------------------------------------------------------------------
// Public API — same signature and return shape as before
// ------------------------------------------------------------------

/**
 * Sends the resume to Gemini across several small, concurrent requests
 * and returns a fully validated, normalized analysis object ready to
 * be saved via the Analysis model.
 *
 * Behavior on partial failure: if some groups fail to parse (even
 * after retry), that group's fields fall back to safe empty defaults
 * rather than failing the whole analysis — the user still gets a
 * usable result instead of a 502. The function only throws if EVERY
 * group fails, since at that point there's nothing useful to return.
 *
 * @param {string} resumeText - Cleaned raw resume text
 * @param {object} extractedData - Structured data from resumeExtractorService
 * @returns {Promise<object>} Normalized analysis result + raw AI response
 */
const generateResumeAnalysis = async (resumeText, extractedData) => {
  const skills = extractedData?.skills || [];

  const settled = await Promise.allSettled(
    GROUPS.map((group) => runGroup(group, resumeText, skills))
  );

  const result = {};
  const rawResponses = {};
  let successCount = 0;

  GROUPS.forEach((group, index) => {
    const outcome = settled[index];
    const groupResult =
      outcome.status === 'fulfilled' ? outcome.value : { key: group.key, parsed: null, success: false };

    if (groupResult.success && groupResult.parsed) {
      group.parseIntoResult(groupResult.parsed, result);
      rawResponses[group.key] = groupResult.rawText;
      successCount += 1;
    } else {
      group.applyFallback(result);
      rawResponses[group.key] = null;
      console.warn(`AI analysis: group "${group.key}" failed after retries — using fallback defaults.`);
    }
  });

  if (successCount === 0) {
    throw new ApiError(
      502,
      'AI analysis service is temporarily unavailable. Please try again shortly.'
    );
  }

  return {
    ...result,
    rawAIResponse: JSON.stringify(rawResponses),
  };
};

module.exports = {
  generateResumeAnalysis,
  // exported for unit testing
  safeParseJson,
  autoCloseJson,
};