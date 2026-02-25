import type { DatasetSummary } from "@/lib/csvAnalysis";
import { Database, Rows3, Columns3, AlertTriangle, Copy } from "lucide-react";

interface DataOverviewProps {
  summary: DatasetSummary;
}

const DataOverview = ({ summary }: DataOverviewProps) => {
  const stats = [
    { label: "Total Rows", value: summary.rows.toLocaleString(), icon: Rows3, color: "text-primary" },
    { label: "Columns", value: summary.columns, icon: Columns3, color: "text-accent" },
    { label: "Missing Values", value: `${summary.totalMissingPct.toFixed(1)}%`, icon: AlertTriangle, color: summary.totalMissingPct > 5 ? "text-destructive" : "text-accent" },
    { label: "Duplicate Rows", value: summary.duplicateRows, icon: Copy, color: summary.duplicateRows > 0 ? "text-[hsl(36,95%,56%)]" : "text-accent" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div key={stat.label} className="stat-card flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <stat.icon className={`w-4 h-4 ${stat.color}`} />
            <span className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</span>
          </div>
          <span className="text-2xl font-bold font-mono">{stat.value}</span>
        </div>
      ))}
    </div>
  );
};

export default DataOverview;
