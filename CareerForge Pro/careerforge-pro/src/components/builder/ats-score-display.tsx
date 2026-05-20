"use client";

import { AtsScoreResult } from "@/lib/ats-score";

type AtsScoreDisplayProps = {
  score: number;
  ats: AtsScoreResult;
};

export function AtsScoreDisplay({ score, ats }: AtsScoreDisplayProps) {
  const getScoreColor = (score: number) => {
    if (score < 50) return "#E24B4A"; // red
    if (score < 75) return "#EF9F27"; // amber
    return "#639922"; // green
  };

  const getScoreLabel = (score: number) => {
    if (score < 50) return "Needs Improvement";
    if (score < 75) return "Good";
    return "Excellent";
  };

  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (score / 100) * circumference;
  const color = getScoreColor(score);

  // Check if we have valid data
  const hasData = ats.totalScore > 0 || ats.matchedKeywords.length > 0 || ats.missingKeywords.length > 0;

  if (!hasData) {
    return (
      <div className="text-xs text-zinc-500 italic">
        Add your resume content and paste a job description to generate your ATS score
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Score Gauge */}
      <div className="flex items-center gap-4">
        <div className="relative size-24">
          <svg className="size-full -rotate-90" viewBox="0 0 100 100">
            {/* Background circle */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="8"
            />
            {/* Progress circle */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color }}>
                {score}
              </div>
              <div className="text-xs text-zinc-500">/100</div>
            </div>
          </div>
        </div>
        <div>
          <div
            className="text-sm font-semibold"
            style={{ color }}
          >
            {getScoreLabel(score)}
          </div>
          <div className="text-xs text-zinc-500 mt-1">
            ATS Compatibility Score
          </div>
        </div>
      </div>

      {/* Score Breakdown */}
      <div className="rounded-lg border bg-white p-4 space-y-3">
        <h4 className="text-sm font-semibold text-zinc-900">Score Breakdown</h4>
        {Object.entries(ats.breakdown).map(([key, item]) => {
          const percentage = (item.score / item.max) * 100;
          const barColor = percentage >= 75 ? 'bg-emerald-500' : percentage >= 50 ? 'bg-amber-500' : 'bg-red-500';
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-700">{item.label}</span>
                <span className="text-zinc-600">{item.score}/{item.max}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-200">
                <div
                  className={`h-full rounded-full ${barColor} transition-all duration-500`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Matched Keywords */}
      {ats.matchedKeywords.length > 0 && (
        <div className="rounded-lg border bg-white p-4 space-y-3">
          <h4 className="text-sm font-semibold text-zinc-900">Matched Keywords ({ats.matchedKeywords.length})</h4>
          <div className="flex flex-wrap gap-1.5">
            {ats.matchedKeywords.map((keyword, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800"
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Missing Keywords */}
      {ats.missingKeywords.length > 0 && (
        <div className="rounded-lg border bg-white p-4 space-y-3">
          <h4 className="text-sm font-semibold text-zinc-900">Missing Keywords ({ats.missingKeywords.length})</h4>
          <div className="flex flex-wrap gap-1.5">
            {ats.missingKeywords.map((keyword, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800"
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {ats.recommendations.length > 0 && (
        <div className="rounded-lg border bg-white p-4 space-y-3">
          <h4 className="text-sm font-semibold text-zinc-900">Recommendations</h4>
          <ul className="space-y-2">
            {ats.recommendations.map((recommendation, idx) => (
              <li
                key={idx}
                className="text-xs text-zinc-600 flex items-start gap-2"
              >
                <span className="text-amber-500 mt-0.5 font-semibold">{idx + 1}.</span>
                {recommendation}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
