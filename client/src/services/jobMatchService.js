import api from './api';

/**
 * Compares a resume against a pasted job description.
 * @param {{ resumeId: string, jobDescription: string }} payload
 */
export const matchJobDescription = async (payload) => {
  const response = await api.post('/job-match', payload);
  return response.data.data; // { jobMatch, analysisId }
};

/**
 * Fetches all previous job match results for a resume.
 * @param {string} resumeId
 */
export const getJobMatchHistory = async (resumeId) => {
  const response = await api.get(`/job-match/${resumeId}`);
  return response.data.data.jobMatches;
};