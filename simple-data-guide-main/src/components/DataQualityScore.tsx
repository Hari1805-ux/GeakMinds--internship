import { Shield, CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import type { DatasetSummary } from "@/lib/csvAnalysis";

interface DataQualityScoreProps {
  summary: DatasetSummary;
}

function computeScore(summary: DatasetSummary): number {
  let score = 100;

  // Penalize missing values (up to -30)
  score -= Math.min(summary.totalMissingPct * 3, 30);

  // Penalize duplicates (up to -20)
  const dupPct = (summary.duplicateRows / Math.max(summary.rows, 1)) * 100;
  score -= Math.min(dupPct * 2, 20);

  // Penalize columns with >50% missing (up to -20)
  const badCols = summary.columnStats.filter((c) => c.missingPct > 50).length;
  score -= Math.min(badCols * 5, 20);

  // Penalize high outlier ratio (up to -15)
  const numCols = summary.columnStats.filter((c) => c.type === "numeric");
  if (numCols.length > 0) {
    const avgOutlierPct =
      numCols.reduce((s, c) => s + ((c.outlierCount || 0) / Math.max(c.count, 1)) * 100, 0) /
      numCols.length;
    score -= Math.min(avgOutlierPct * 2, 15);
  }

  // Bonus: many unique columns with good coverage (+5)
  const goodCols = summary.columnStats.filter((c) => c.missingPct < 1).length;
  if (goodCols / Math.max(summary.columns, 1) > 0.8) score += 5;

  return Math.max(0, Math.min(100, Math.round(score)));
}

function getScoreInfo(score: number) {
  if (score >= 80) return { label: "Excellent", color: "text-accent", bg: "bg-accent", Icon: CheckCircle };
  if (score >= 60) return { label: "Good", color: "text-primary", bg: "bg-primary", Icon: Shield };
  if (score >= 40) return { label: "Fair", color: "text-[hsl(36,95%,56%)]", bg: "bg-[hsl(36,95%,56%)]", Icon: AlertTriangle };
  return { label: "Poor", color: "text-destructive", bg: "bg-destructive", Icon: XCircle };
}

const DataQualityScore = ({ summary }: DataQualityScoreProps) => {
  const score = computeScore(summary);
  const { label, color, bg, Icon } = getScoreInfo(score);

  const issues: string[] = [];
  if (summary.totalMissingPct > 5) issues.push(`${summary.totalMissingPct.toFixed(1)}% missing values`);
  if (summary.duplicateRows > 0) issues.push(`${summary.duplicateRows} duplicate rows`);
  const highMissing = summary.columnStats.filter((c) => c.missingPct > 20);
  if (highMissing.length > 0) issues.push(`${highMissing.length} columns with >20% missing`);
  const outlierCols = summary.columnStats.filter((c) => (c.outlierCount || 0) > 0);
  if (outlierCols.length > 0) issues.push(`${outlierCols.length} columns with outliers`);

  return (
    <div className="stat-card flex items-center gap-5">
      <div className="relative w-20 h-20 flex-shrink-0">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--secondary))" strokeWidth="8" />
          <circle
            cx="50" cy="50" r="42" fill="none"
            stroke={`hsl(var(--${score >= 80 ? "accent" : score >= 60 ? "primary" : score >= 40 ? "chart-4" : "destructive"}))`}
            strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${(score / 100) * 264} 264`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-xl font-bold font-mono ${color}`}>{score}</span>
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <Icon className={`w-4 h-4 ${color}`} />
          <span className={`text-sm font-semibold ${color}`}>{label} Quality</span>
        </div>
        {issues.length > 0 ? (
          <ul className="space-y-0.5">
            {issues.map((issue) => (
              <li key={issue} className="text-xs text-muted-foreground">• {issue}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">No significant data quality issues found.</p>
        )}
      </div>
    </div>
  );
};

export default DataQualityScore;
