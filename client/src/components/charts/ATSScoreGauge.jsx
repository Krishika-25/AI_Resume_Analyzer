import { RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts';
import { getScoreRange } from '../../utils/constants';

/**
 * Semi-circular gauge visualization for the ATS score (0-100).
 * @param {number} score
 */
const ATSScoreGauge = ({ score }) => {
  const range = getScoreRange(score);
  const data = [{ name: 'ATS Score', value: score, fill: range.color }];

  return (
    <div className="relative flex flex-col items-center">
      <RadialBarChart
        width={220}
        height={140}
        cx="50%"
        cy="100%"
        innerRadius="80%"
        outerRadius="130%"
        barSize={18}
        data={data}
        startAngle={180}
        endAngle={0}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
        <RadialBar dataKey="value" cornerRadius={10} background={{ fill: '#e5e7eb' }} />
      </RadialBarChart>

      <div className="absolute top-[68px] flex flex-col items-center">
        <span className="text-3xl font-bold" style={{ color: range.color }}>
          {score}
        </span>
        <span className="text-xs text-gray-500">out of 100</span>
      </div>

      <span
        className="mt-1 text-sm font-medium px-3 py-1 rounded-full"
        style={{ color: range.color, backgroundColor: `${range.color}1A` }}
      >
        {range.label}
      </span>
    </div>
  );
};

export default ATSScoreGauge;