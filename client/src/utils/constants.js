export const MAX_FILE_SIZE_MB = 5;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const ACCEPTED_FILE_TYPE = 'application/pdf';

export const ATS_SCORE_RANGES = {
  EXCELLENT: { min: 80, max: 100, label: 'Excellent', color: '#16a34a' },
  GOOD: { min: 60, max: 79, label: 'Good', color: '#2563eb' },
  FAIR: { min: 40, max: 59, label: 'Fair', color: '#d97706' },
  POOR: { min: 0, max: 39, label: 'Needs Work', color: '#dc2626' },
};

export const getScoreRange = (score) => {
  if (score >= ATS_SCORE_RANGES.EXCELLENT.min) return ATS_SCORE_RANGES.EXCELLENT;
  if (score >= ATS_SCORE_RANGES.GOOD.min) return ATS_SCORE_RANGES.GOOD;
  if (score >= ATS_SCORE_RANGES.FAIR.min) return ATS_SCORE_RANGES.FAIR;
  return ATS_SCORE_RANGES.POOR;
};

export const CHART_COLORS = [
  '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
  '#10b981', '#06b6d4', '#f43f5e', '#84cc16',
];

export const ROUTES = {
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  ANALYSIS: '/analysis',
  JOB_MATCH: '/job-match',
};