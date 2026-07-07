import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  getAllResumes,
  uploadResume as uploadResumeApi,
  deleteResume as deleteResumeApi,
} from '../services/resumeService';

/**
 * Manages the list of the current user's uploaded resumes:
 * fetching, uploading (with progress), and deleting, with
 * toast feedback and automatic list refresh after mutations.
 */
const useResumes = () => {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const fetchResumes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllResumes();
      setResumes(data);
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to load resumes';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const uploadResume = useCallback(
    async (file) => {
      setUploading(true);
      setUploadProgress(0);
      try {
        const newResume = await uploadResumeApi(file, (percent) => {
          setUploadProgress(percent);
        });
        setResumes((prev) => [newResume, ...prev]);
        toast.success('Resume uploaded and parsed successfully');
        return newResume;
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to upload resume';
        toast.error(message);
        throw err;
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
    },
    []
  );

  const deleteResume = useCallback(async (resumeId) => {
    try {
      await deleteResumeApi(resumeId);
      setResumes((prev) => prev.filter((r) => r.id !== resumeId));
      toast.success('Resume deleted successfully');
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to delete resume';
      toast.error(message);
      throw err;
    }
  }, []);

  return {
    resumes,
    loading,
    error,
    uploading,
    uploadProgress,
    uploadResume,
    deleteResume,
    refetch: fetchResumes,
  };
};

export default useResumes;