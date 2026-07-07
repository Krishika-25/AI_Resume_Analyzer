import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Trash2, Eye, Inbox, X } from 'lucide-react';
import useResumes from '../hooks/useResumes';
import UploadBox from '../components/UploadBox';
import Loader from '../components/Loader';
import { formatFileSize, formatDate } from '../utils/formatters';

const Dashboard = () => {
  const {
    resumes,
    loading,
    error,
    uploading,
    uploadProgress,
    uploadResume,
    deleteResume,
  } = useResumes();

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const navigate = useNavigate();

  const handleUpload = async (file) => {
    const newResume = await uploadResume(file);
    navigate(`/analysis/${newResume.id}`);
  };

  const handleConfirmDelete = async (resumeId) => {
    setDeletingId(resumeId);
    try {
      await deleteResume(resumeId);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">
          Upload a resume to get AI-powered analysis and ATS scoring
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-8">
        <h2 className="font-semibold text-gray-900 mb-4">Upload New Resume</h2>
        <UploadBox
          onUpload={handleUpload}
          uploading={uploading}
          uploadProgress={uploadProgress}
        />
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Resume History</h2>

        {loading ? (
          <div className="py-12">
            <Loader message="Loading your resumes..." />
          </div>
        ) : error ? (
          <p className="text-center text-red-500 text-sm py-8">{error}</p>
        ) : resumes.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-gray-400">
            <Inbox className="w-10 h-10 mb-2" />
            <p className="text-sm">No resumes uploaded yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {resumes.map((resume) => (
              <div
                key={resume.id}
                className="flex items-center justify-between gap-4 p-4 border border-gray-100 rounded-xl hover:border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="bg-primary-50 p-2 rounded-lg shrink-0">
                    <FileText className="w-5 h-5 text-primary-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">
                      {resume.originalFileName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(resume.fileSize)} · {formatDate(resume.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => navigate(`/analysis/${resume.id}`)}
                    title="View Analysis"
                    className="p-2 rounded-lg text-gray-500 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                  >
                    <Eye className="w-4.5 h-4.5" />
                  </button>

                  {confirmDeleteId === resume.id ? (
                    <div className="flex items-center gap-1 bg-red-50 rounded-lg px-1">
                      <button
                        onClick={() => handleConfirmDelete(resume.id)}
                        disabled={deletingId === resume.id}
                        className="text-xs font-medium text-red-600 px-2 py-1.5 hover:bg-red-100 rounded-md disabled:opacity-50"
                      >
                        {deletingId === resume.id ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="p-1 text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(resume.id)}
                      title="Delete Resume"
                      className="p-2 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;