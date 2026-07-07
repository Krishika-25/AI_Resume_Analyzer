import { CheckCircle2, XCircle } from 'lucide-react';

/**
 * Displays overall resume completeness percentage plus a section-by-section
 * checklist derived from the resume's extractedData.
 * @param {number} completeness - 0-100 percentage from AI analysis
 * @param {object} extractedData - Structured resume data (for section checklist)
 */
const ResumeCompletenessChart = ({ completeness, extractedData }) => {
  const sections = [
    { label: 'Contact Info', present: Boolean(extractedData?.email && extractedData?.phone) },
    { label: 'Skills', present: (extractedData?.skills?.length || 0) > 0 },
    { label: 'Education', present: (extractedData?.education?.length || 0) > 0 },
    { label: 'Experience', present: (extractedData?.experience?.length || 0) > 0 },
    { label: 'Projects', present: (extractedData?.projects?.length || 0) > 0 },
    { label: 'Certifications', present: (extractedData?.certifications?.length || 0) > 0 },
  ];

  const barColor = completeness >= 80 ? '#16a34a' : completeness >= 50 ? '#d97706' : '#dc2626';

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">Overall Completeness</span>
        <span className="text-sm font-semibold" style={{ color: barColor }}>
          {completeness}%
        </span>
      </div>

      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden mb-5">
        <div
          className="h-3 rounded-full transition-all duration-500"
          style={{ width: `${completeness}%`, backgroundColor: barColor }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {sections.map((section) => (
          <div key={section.label} className="flex items-center gap-2 text-sm">
            {section.present ? (
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span className={section.present ? 'text-gray-700' : 'text-gray-400'}>
              {section.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ResumeCompletenessChart;