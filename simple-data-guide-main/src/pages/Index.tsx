import { useState, useCallback } from "react";
import FileUpload from "@/components/FileUpload";
import DataOverview from "@/components/DataOverview";
import DataQualityScore from "@/components/DataQualityScore";
import ColumnDetails from "@/components/ColumnDetails";
import DataVisualizations from "@/components/DataVisualizations";
import AIInsights from "@/components/AIInsights";
import AskQuestion from "@/components/AskQuestion";
import { analyzeDataset, computeCorrelations } from "@/lib/csvAnalysis";
import type { DatasetSummary, CorrelationPair } from "@/lib/csvAnalysis";
import { BarChart3, Sparkles } from "lucide-react";

const Index = () => {
  const [summary, setSummary] = useState<DatasetSummary | null>(null);
  const [correlations, setCorrelations] = useState<CorrelationPair[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<string[][]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleFileLoaded = useCallback((h: string[], d: string[][]) => {
    setIsLoading(true);
    requestAnimationFrame(() => {
      const maxRows = 50000;
      const sampled = d.length > maxRows
        ? d.filter((_, i) => i % Math.ceil(d.length / maxRows) === 0)
        : d;
      
      setHeaders(h);
      setData(sampled);
      const s = analyzeDataset(h, d);
      setSummary(s);
      setCorrelations(computeCorrelations(h, sampled, s.columnStats));
      setIsLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-50 bg-background/80">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight">DataLens</h1>
            <p className="text-xs text-muted-foreground">AI-Powered CSV Analyst</p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {!summary ? (
          <div className="flex flex-col items-center justify-center min-h-[70vh] gap-8">
            <div className="text-center space-y-3 max-w-lg">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-2">
                <Sparkles className="w-3 h-3" /> AI-Powered Analysis
              </div>
              <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight">
                Turn raw data into{" "}
                <span className="gradient-text">clear insights</span>
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Upload any CSV file and instantly get summaries, visualizations,
                outlier detection, correlation analysis, and AI-powered insights in plain English.
              </p>
            </div>
            <div className="w-full max-w-md">
              <FileUpload onFileLoaded={handleFileLoaded} isLoading={isLoading} />
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Analysis Results</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  {summary.rows.toLocaleString()} rows × {summary.columns} columns
                </p>
              </div>
              <div className="w-48">
                <FileUpload onFileLoaded={handleFileLoaded} isLoading={isLoading} />
              </div>
            </div>

            {/* Overview + Quality Score */}
            <div className="grid md:grid-cols-[1fr_auto] gap-4">
              <DataOverview summary={summary} />
              <DataQualityScore summary={summary} />
            </div>

            <DataVisualizations
              stats={summary.columnStats}
              headers={headers}
              data={data}
              correlations={correlations}
            />

            {/* AI Section */}
            <div className="grid md:grid-cols-2 gap-6">
              <AIInsights summary={summary} correlations={correlations} />
              <AskQuestion summary={summary} correlations={correlations} />
            </div>

            <ColumnDetails stats={summary.columnStats} />
          </>
        )}
      </main>
    </div>
  );
};

export default Index;
