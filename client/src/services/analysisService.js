import api from './api';

/**
 * Triggers AI analysis on a resume that has already been uploaded.
 * @param {string} resumeId
 */
export const analyzeResume = async (resumeId) => {
  const response = await api.post(`/analysis/${resumeId}`);
  return response.data.data.analysis;
};

/**
 * Fetches the most recent analysis for a specific resume.
 * @param {string} resumeId
 */
export const getAnalysisByResumeId = async (resumeId) => {
  const response = await api.get(`/analysis/${resumeId}`);
  return response.data.data.analysis;
};

/**
 * Fetches all analyses for the current user (used for dashboard stats/history).
 */
export const getAllAnalyses = async () => {
  const response = await api.get('/analysis');
  return response.data.data.analyses;
};