import api from './api';

/**
 * Uploads a resume PDF file.
 * @param {File} file - The PDF file object
 * @param {(percent: number) => void} onProgress - Optional upload progress callback
 */
export const uploadResume = async (file, onProgress) => {
  const formData = new FormData();
  formData.append('resume', file);

  const response = await api.post('/resumes/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percent);
      }
    },
  });

  return response.data.data.resume;
};

/**
 * Fetches all resumes uploaded by the current user (history).
 */
export const getAllResumes = async () => {
  const response = await api.get('/resumes');
  return response.data.data.resumes;
};

/**
 * Fetches a single resume by ID, including its latest analysis if present.
 */
export const getResumeById = async (resumeId) => {
  const response = await api.get(`/resumes/${resumeId}`);
  return response.data.data; // { resume, latestAnalysis }
};

/**
 * Deletes a resume and its associated analyses.
 */
export const deleteResume = async (resumeId) => {
  const response = await api.delete(`/resumes/${resumeId}`);
  return response.data;
};