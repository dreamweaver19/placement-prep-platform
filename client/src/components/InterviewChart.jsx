import { Bot } from 'lucide-react';

export default function InterviewChart({ sessions }) {
  if (sessions.length === 0) {
    return (
      <div className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-center p-4">
        <Bot className="h-8 w-8 text-slate-400 mb-2" />
        <p className="text-sm font-medium text-slate-900">No interviews yet</p>
        <p className="text-xs text-slate-500 mt-1 max-w-xs">Complete a mock interview to see your scores here.</p>
      </div>
    );
  }

  const sortedSessions = sessions.slice(0, 7).reverse();

  const paddingX = 30;
  const paddingY = 25;
  const chartWidth = 320;
  const chartHeight = 160;

  const pointsCount = sortedSessions.length;
  const stepX = pointsCount > 1 ? (chartWidth - paddingX * 2) / (pointsCount - 1) : 0;

  const points = sortedSessions.map((session, idx) => {
    const score = session.overallScore || 0;
    const x = pointsCount === 1 ? chartWidth / 2 : paddingX + idx * stepX;
    const y = chartHeight - paddingY - (score / 10) * (chartHeight - paddingY * 2);
    return { x, y, score, date: new Date(session.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), company: session.company };
  });

  let pathD = '';
  let areaD = '';

  if (points.length > 0) {
    pathD = `M ${points[0].x} ${points[0].y}`;
    areaD = `M ${points[0].x} ${chartHeight - paddingY} L ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length; i++) {
      pathD += ` L ${points[i].x} ${points[i].y}`;
      areaD += ` L ${points[i].x} ${points[i].y}`;
    }

    areaD += ` L ${points[points.length - 1].x} ${chartHeight - paddingY} Z`;
  }

  return (
    <div className="w-full overflow-x-auto">
      <svg role="img" aria-label={"Recent interview scores out of 10: " + points.map(p => p.score).join(", ")} className="mx-auto h-auto w-full max-w-[320px]" width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--chart)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} stroke="var(--color-slate-100)" strokeWidth="1" />
        <line x1={paddingX} y1={(chartHeight) / 2} x2={chartWidth - paddingX} y2={(chartHeight) / 2} stroke="var(--color-slate-100)" strokeWidth="1" />
        <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="var(--color-slate-200)" strokeWidth="1" />

        <text x={paddingX - 8} y={paddingY + 4} fill="var(--color-slate-500)" fontSize="9" textAnchor="end">10</text>
        <text x={paddingX - 8} y={(chartHeight) / 2 + 3} fill="var(--color-slate-500)" fontSize="9" textAnchor="end">5</text>
        <text x={paddingX - 8} y={chartHeight - paddingY + 3} fill="var(--color-slate-500)" fontSize="9" textAnchor="end">0</text>

        {points.length > 0 && (
          <path d={areaD} fill="url(#chartGradient)" />
        )}

        {points.length > 0 && (
          <path d={pathD} fill="none" stroke="var(--chart)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((pt, idx) => (
          <g key={idx} className="group cursor-pointer">
            <circle cx={pt.x} cy={pt.y} r="4" fill="var(--color-white)" stroke="var(--chart)" strokeWidth="2" />
            <circle cx={pt.x} cy={pt.y} r="7" fill="transparent" className="hover:fill-indigo-500/10" />
            <title>{`${pt.company}: ${pt.score}/10 on ${pt.date}`}</title>
          </g>
        ))}

        {points.map((pt, idx) => (
          <text key={idx} x={pt.x} y={chartHeight - 8} fill="var(--color-slate-500)" fontSize="8" textAnchor="middle">
            {pt.date}
          </text>
        ))}
      </svg>
    </div>
  );
}
