import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Award,
  BookOpen,
  ListChecks,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { getResumeById } from '../services/resumeService';
import { analyzeResume as analyzeResumeApi } from '../services/analysisService';
import Loader from '../components/Loader';
import ATSScoreGauge from '../components/charts/ATSScoreGauge';
import SkillDistributionChart from '../components/charts/SkillDistributionChart';
import ResumeCompletenessChart from '../components/charts/ResumeCompletenessChart';
import ExperienceTimelineChart from '../components/charts/ExperienceTimelineChart';

const ResumeAnalysis = () => {
  const { resumeId } = useParams();
  const navigate = useNavigate();

  const [resume, setResume] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getResumeById(resumeId);
      setResume(data.resume);
      setAnalysis(data.latestAnalysis);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load resume');
    } finally {
      setLoading(false);
    }
  }, [resumeId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    try {
      const result = await analyzeResumeApi(resumeId);
      setAnalysis(result);
      toast.success('Analysis complete!');
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to analyze resume';
      toast.error(message);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader message="Loading resume..." size="lg" />
      </div>
    );
  }

  if (error || !resume) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-red-500 mb-4">{error || 'Resume not found'}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="text-primary-600 font-medium hover:underline"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      <div className="flex items-center justify-between flex-wrap gap-3 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{resume.originalFileName}</h1>
          <p className="text-gray-500 text-sm mt-1">
            {resume.extractedData?.name || 'Resume Analysis'}
          </p>
        </div>

        <button
          onClick={handleRunAnalysis}
          disabled={analyzing}
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-300 text-white font-medium px-4 py-2.5 rounded-lg transition-colors"
        >
          {analyzing ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          {analyzing ? 'Analyzing...' : analysis ? 'Re-run Analysis' : 'Run AI Analysis'}
        </button>
      </div>

      {analyzing && !analysis && (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 flex items-center justify-center">
          <Loader message="AI is analyzing your resume — this can take a few seconds..." size="lg" />
        </div>
      )}

      {!analysis && !analyzing && (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
          <Sparkles className="w-10 h-10 text-primary-400 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">No analysis yet</p>
          <p className="text-sm text-gray-500 mt-1">
            Click "Run AI Analysis" to get your ATS score, strengths, weaknesses, and more.
          </p>
        </div>
      )}

      {analysis && (
        <div className="space-y-6">
          {/* Top row: ATS Gauge + Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center">
              <h3 className="font-semibold text-gray-900 mb-2 self-start">ATS Score</h3>
              <ATSScoreGauge score={analysis.atsScore} />
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 lg:col-span-2">
              <h3 className="font-semibold text-gray-900 mb-3">Summary</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{analysis.summary}</p>
            </div>
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Skill Distribution</h3>
              <SkillDistributionChart skillDistribution={analysis.skillDistribution} />
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Resume Completeness</h3>
              <ResumeCompletenessChart
                completeness={analysis.resumeCompleteness}
                extractedData={resume.extractedData}
              />
            </div>
          </div>

          {/* Experience timeline */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Experience Timeline</h3>
            <ExperienceTimelineChart experience={resume.extractedData?.experience} />
          </div>

          {/* Strengths + Weaknesses */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InfoCard
              icon={CheckCircle2}
              iconColor="text-green-600"
              iconBg="bg-green-50"
              title="Strengths"
              items={analysis.strengths}
            />
            <InfoCard
              icon={AlertTriangle}
              iconColor="text-amber-600"
              iconBg="bg-amber-50"
              title="Weaknesses"
              items={analysis.weaknesses}
            />
          </div>

          {/* Missing skills + keywords */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TagCard title="Missing Skills" tags={analysis.missingSkills} tagColor="bg-red-50 text-red-600" />
            <TagCard
              title="Missing ATS Keywords"
              tags={analysis.missingKeywords}
              tagColor="bg-orange-50 text-orange-600"
            />
          </div>

          {/* Grammar + Improvement Tips */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InfoCard
              icon={BookOpen}
              iconColor="text-blue-600"
              iconBg="bg-blue-50"
              title="Grammar Suggestions"
              items={analysis.grammarSuggestions}
            />
            <InfoCard
              icon={TrendingUp}
              iconColor="text-purple-600"
              iconBg="bg-purple-50"
              title="Improvement Tips"
              items={analysis.improvementTips}
            />
          </div>

          {/* Job roles + Certifications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TagCard
              title="Suggested Job Roles"
              tags={analysis.suggestedJobRoles}
              tagColor="bg-primary-50 text-primary-700"
            />
            <TagCard
              title="Recommended Certifications"
              tags={analysis.recommendedCertifications}
              tagColor="bg-indigo-50 text-indigo-600"
            />
          </div>

          {/* Action Plan */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-primary-50 p-1.5 rounded-lg">
                <ListChecks className="w-4.5 h-4.5 text-primary-600" />
              </div>
              <h3 className="font-semibold text-gray-900">Action Plan</h3>
            </div>
            <ol className="space-y-2.5">
              {analysis.actionPlan?.map((step, index) => (
                <li key={index} className="flex items-start gap-3 text-sm text-gray-700">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-semibold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Reusable card for displaying a titled list of bullet items
 * (strengths, weaknesses, grammar suggestions, improvement tips).
 */
const InfoCard = ({ icon: Icon, iconColor, iconBg, title, items }) => (
  <div className="bg-white border border-gray-200 rounded-2xl p-6">
    <div className="flex items-center gap-2 mb-4">
      <div className={`${iconBg} p-1.5 rounded-lg`}>
        <Icon className={`w-4.5 h-4.5 ${iconColor}`} />
      </div>
      <h3 className="font-semibold text-gray-900">{title}</h3>
    </div>
    {items && items.length > 0 ? (
      <ul className="space-y-2">
        {items.map((item, index) => (
          <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            {item}
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-gray-400">None identified</p>
    )}
  </div>
);

/**
 * Reusable card for displaying a titled list of pill/tag items
 * (missing skills, keywords, job roles, certifications).
 */
const TagCard = ({ title, tags, tagColor }) => (
  <div className="bg-white border border-gray-200 rounded-2xl p-6">
    <h3 className="font-semibold text-gray-900 mb-4">{title}</h3>
    {tags && tags.length > 0 ? (
      <div className="flex flex-wrap gap-2">
        {tags.map((tag, index) => (
          <span
            key={index}
            className={`text-xs font-medium px-2.5 py-1 rounded-full ${tagColor}`}
          >
            {tag}
          </span>
        ))}
      </div>
    ) : (
      <p className="text-sm text-gray-400">None identified</p>
    )}
  </div>
);

export default ResumeAnalysis;