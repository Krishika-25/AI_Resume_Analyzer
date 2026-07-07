import { useState, useEffect } from 'react';
import { Target, Sparkles, CheckCircle2, XCircle, Lightbulb } from 'lucide-react';
import toast from 'react-hot-toast';

import { getAllResumes } from '../services/resumeService';
import { matchJobDescription } from '../services/jobMatchService';
import Loader from '../components/Loader';

const MIN_JD_LENGTH = 50;
const MAX_JD_LENGTH = 10000;

const JobMatch = () => {
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [matching, setMatching] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const fetchResumes = async () => {
      try {
        const data = await getAllResumes();
        setResumes(data);
        if (data.length > 0) setSelectedResumeId(data[0].id);
      } catch (error) {
        toast.error('Failed to load your resumes');
      } finally {
        setLoadingResumes(false);
      }
    };
    fetchResumes();
  }, []);

  const isJdValid =
    jobDescription.trim().length >= MIN_JD_LENGTH &&
    jobDescription.trim().length <= MAX_JD_LENGTH;

  const handleMatch = async (e) => {
    e.preventDefault();

    if (!selectedResumeId) {
      toast.error('Please select a resume first');
      return;
    }
    if (!isJdValid) {
      toast.error(`Job description must be between ${MIN_JD_LENGTH} and ${MAX_JD_LENGTH} characters`);
      return;
    }

    setMatching(true);
    setResult(null);
    try {
      const data = await matchJobDescription({
        resumeId: selectedResumeId,
        jobDescription: jobDescription.trim(),
      });
      setResult(data.jobMatch);
      toast.success('Job match analysis complete!');
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to run job match analysis';
      toast.error(message);
    } finally {
      setMatching(false);
    }
  };

  const getMatchColor = (percentage) => {
    if (percentage >= 75) return { text: 'text-green-600', bg: 'bg-green-50', ring: '#16a34a' };
    if (percentage >= 50) return { text: 'text-amber-600', bg: 'bg-amber-50', ring: '#d97706' };
    return { text: 'text-red-600', bg: 'bg-red-50', ring: '#dc2626' };
  };

  if (loadingResumes) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader message="Loading your resumes..." size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Job Match</h1>
        <p className="text-gray-500 mt-1">
          Compare your resume against a job description to see how well you match
        </p>
      </div>

      {resumes.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
          <Target className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">No resumes uploaded yet</p>
          <p className="text-sm text-gray-500 mt-1">
            Upload a resume from the Dashboard before running a job match.
          </p>
        </div>
      ) : (
        <>
          <form
            onSubmit={handleMatch}
            className="bg-white border border-gray-200 rounded-2xl p-6 mb-6"
          >
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Select Resume
              </label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                {resumes.map((resume) => (
                  <option key={resume.id} value={resume.id}>
                    {resume.originalFileName}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Job Description
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={8}
                placeholder="Paste the full job description here..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              />
              <div className="flex justify-between mt-1">
                <span
                  className={`text-xs ${
                    jobDescription.length > 0 && !isJdValid ? 'text-red-500' : 'text-gray-400'
                  }`}
                >
                  Minimum {MIN_JD_LENGTH} characters
                </span>
                <span className="text-xs text-gray-400">
                  {jobDescription.length}/{MAX_JD_LENGTH}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={matching}
              className="w-full mt-4 flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-300 text-white font-medium py-2.5 rounded-lg transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              {matching ? 'Analyzing Match...' : 'Analyze Match'}
            </button>
          </form>

          {matching && (
            <div className="bg-white border border-gray-200 rounded-2xl p-12 flex items-center justify-center">
              <Loader message="Comparing your resume against the job description..." size="lg" />
            </div>
          )}

          {result && !matching && (
            <div className="space-y-6 animate-fadeIn">
              <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col items-center">
                <h3 className="font-semibold text-gray-900 mb-4 self-start">Match Percentage</h3>
                <div
                  className={`w-32 h-32 rounded-full flex items-center justify-center ${getMatchColor(result.matchPercentage).bg}`}
                  style={{
                    background: `conic-gradient(${getMatchColor(result.matchPercentage).ring} ${result.matchPercentage * 3.6}deg, #e5e7eb 0deg)`,
                  }}
                >
                  <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center">
                    <span className={`text-2xl font-bold ${getMatchColor(result.matchPercentage).text}`}>
                      {result.matchPercentage}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <CheckCircle2 className="w-4.5 h-4.5 text-green-600" />
                    <h3 className="font-semibold text-gray-900">Matching Skills</h3>
                  </div>
                  {result.matchingSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {result.matchingSkills.map((skill, i) => (
                        <span
                          key={i}
                          className="text-xs font-medium px-2.5 py-1 rounded-full bg-green-50 text-green-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">No matching skills found</p>
                  )}
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <XCircle className="w-4.5 h-4.5 text-red-500" />
                    <h3 className="font-semibold text-gray-900">Missing Skills</h3>
                  </div>
                  {result.missingSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {result.missingSkills.map((skill, i) => (
                        <span
                          key={i}
                          className="text-xs font-medium px-2.5 py-1 rounded-full bg-red-50 text-red-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">No missing skills identified</p>
                  )}
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="w-4.5 h-4.5 text-amber-500" />
                  <h3 className="font-semibold text-gray-900">Suggestions</h3>
                </div>
                <ul className="space-y-2">
                  {result.suggestions.map((suggestion, i) => (
                    <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default JobMatch;