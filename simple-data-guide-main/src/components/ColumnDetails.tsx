import type { ColumnStats } from "@/lib/csvAnalysis";
import { Hash, Type, Calendar, FileText, AlertCircle } from "lucide-react";

interface ColumnDetailsProps {
  stats: ColumnStats[];
}

const typeIcon = {
  numeric: Hash,
  categorical: Type,
  datetime: Calendar,
  text: FileText,
};

const typeColor = {
  numeric: "bg-primary/15 text-primary",
  categorical: "bg-accent/15 text-accent",
  datetime: "bg-[hsl(280,65%,60%)]/15 text-[hsl(280,65%,60%)]",
  text: "bg-[hsl(36,95%,56%)]/15 text-[hsl(36,95%,56%)]",
};

const ColumnDetails = ({ stats }: ColumnDetailsProps) => {
  return (
    <div className="glass-card overflow-hidden">
      <div className="p-5 border-b border-border/50">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Column Analysis</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/30">
              {["Column", "Type", "Non-null", "Missing %", "Unique", "Stats"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stats.map((col) => {
              const Icon = typeIcon[col.type];
              return (
                <tr key={col.name} className="border-b border-border/20 hover:bg-secondary/30 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-foreground">{col.name}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium ${typeColor[col.type]}`}>
                      <Icon className="w-3 h-3" />
                      {col.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-muted-foreground">{col.count - col.missing}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-secondary overflow-hidden">
                        <div
                          className={`h-full rounded-full ${col.missingPct > 10 ? "bg-destructive" : col.missingPct > 0 ? "bg-[hsl(36,95%,56%)]" : "bg-accent"}`}
                          style={{ width: `${Math.min(col.missingPct, 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">{col.missingPct.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-muted-foreground">{col.unique}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground font-mono">
                    {col.type === "numeric" && col.mean !== undefined && (
                      <span>μ={col.mean.toFixed(2)} σ={col.std?.toFixed(2)}</span>
                    )}
                    {col.type === "categorical" && col.topValues && (
                      <span>top: {col.topValues[0]?.value}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ColumnDetails;
