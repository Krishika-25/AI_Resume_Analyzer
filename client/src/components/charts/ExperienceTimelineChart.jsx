import { Briefcase } from 'lucide-react';

/**
 * Displays work experience entries as a vertical timeline.
 * @param {Array<{title: string, company: string, duration: string, description: string}>} experience
 */
const ExperienceTimelineChart = ({ experience }) => {
  if (!experience || experience.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-gray-400 text-sm">
        No experience entries detected in this resume
      </div>
    );
  }

  return (
    <div className="relative pl-6">
      <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-gray-200" />

      <div className="space-y-6">
        {experience.map((exp, index) => (
          <div key={index} className="relative">
            <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-primary-600 border-2 border-white flex items-center justify-center">
              <Briefcase className="w-2.5 h-2.5 text-white" />
            </div>

            <div>
              <div className="flex items-center justify-between flex-wrap gap-1">
                <h4 className="font-medium text-gray-900 text-sm">
                  {exp.title || 'Untitled Role'}
                </h4>
                {exp.duration && (
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                    {exp.duration}
                  </span>
                )}
              </div>
              {exp.company && (
                <p className="text-sm text-primary-600 font-medium">{exp.company}</p>
              )}
              {exp.description && (
                <p className="text-sm text-gray-500 mt-1 line-clamp-3">{exp.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ExperienceTimelineChart;