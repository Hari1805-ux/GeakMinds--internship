import { useState, useCallback } from "react";
import { Sparkles, Loader2, RefreshCw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { streamAI } from "@/lib/aiStream";
import type { DatasetSummary, CorrelationPair } from "@/lib/csvAnalysis";

interface AIInsightsProps {
  summary: DatasetSummary;
  correlations: CorrelationPair[];
}

function buildSummaryText(summary: DatasetSummary, correlations: CorrelationPair[]): string {
  const lines: string[] = [];
  lines.push(`Dataset: ${summary.rows} rows × ${summary.columns} columns`);
  lines.push(`Total missing: ${summary.totalMissing} (${summary.totalMissingPct.toFixed(1)}%)`);
  lines.push(`Duplicate rows: ${summary.duplicateRows}`);
  lines.push("");
  lines.push("Columns:");
  for (const col of summary.columnStats) {
    let info = `- ${col.name} (${col.type}): ${col.count - col.missing} non-null, ${col.missingPct.toFixed(1)}% missing, ${col.unique} unique`;
    if (col.type === "numeric" && col.mean !== undefined) {
      info += ` | mean=${col.mean.toFixed(2)}, median=${col.median?.toFixed(2)}, std=${col.std?.toFixed(2)}, min=${col.min}, max=${col.max}, outliers=${col.outlierCount}`;
    }
    if (col.type === "categorical" && col.topValues) {
      info += ` | top: ${col.topValues.slice(0, 3).map(v => `${v.value}(${v.count})`).join(", ")}`;
    }
    lines.push(info);
  }
  if (correlations.length > 0) {
    lines.push("");
    lines.push("Top correlations:");
    correlations.slice(0, 5).forEach(c => {
      lines.push(`- ${c.col1} ↔ ${c.col2}: ${c.correlation.toFixed(3)}`);
    });
  }
  return lines.join("\n");
}

const AIInsights = ({ summary, correlations }: AIInsightsProps) => {
  const [insights, setInsights] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasGenerated, setHasGenerated] = useState(false);

  const generate = useCallback(() => {
    setInsights("");
    setIsLoading(true);
    setError(null);
    setHasGenerated(true);

    const summaryText = buildSummaryText(summary, correlations);

    streamAI({
      datasetSummary: summaryText,
      type: "insights",
      onDelta: (chunk) => setInsights((prev) => prev + chunk),
      onDone: () => setIsLoading(false),
      onError: (err) => {
        setError(err);
        setIsLoading(false);
      },
    });
  }, [summary, correlations]);

  return (
    <div className="glass-card overflow-hidden">
      <div className="p-5 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            AI-Powered Insights
          </h3>
        </div>
        <button
          onClick={generate}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : hasGenerated ? (
            <RefreshCw className="w-3.5 h-3.5" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          {isLoading ? "Analyzing…" : hasGenerated ? "Regenerate" : "Generate Insights"}
        </button>
      </div>

      <div className="p-5">
        {error && (
          <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3 mb-3">
            {error}
          </div>
        )}
        {!hasGenerated && !isLoading && (
          <p className="text-sm text-muted-foreground text-center py-8">
            Click "Generate Insights" to get AI-powered analysis of your dataset in plain English.
          </p>
        )}
        {(insights || isLoading) && (
          <div className="prose prose-invert prose-sm max-w-none text-foreground
            prose-headings:text-foreground prose-strong:text-foreground
            prose-p:text-muted-foreground prose-li:text-muted-foreground
            prose-a:text-primary">
            <ReactMarkdown>{insights}</ReactMarkdown>
            {isLoading && (
              <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-0.5" />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIInsights;
