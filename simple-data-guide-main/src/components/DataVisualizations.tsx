import React, { useState } from "react";
import type { ColumnStats } from "@/lib/csvAnalysis";
import type { CorrelationPair } from "@/lib/csvAnalysis";
import { getDistributionData } from "@/lib/csvAnalysis";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, ScatterChart, Scatter,
} from "recharts";

interface DataVisualizationsProps {
  stats: ColumnStats[];
  headers: string[];
  data: string[][];
  correlations: CorrelationPair[];
}

const CHART_COLORS = [
  "hsl(199, 89%, 48%)",
  "hsl(160, 84%, 39%)",
  "hsl(280, 65%, 60%)",
  "hsl(36, 95%, 56%)",
  "hsl(340, 75%, 55%)",
  "hsl(199, 89%, 68%)",
  "hsl(160, 84%, 59%)",
  "hsl(280, 65%, 75%)",
];

const CustomTooltip = React.forwardRef<HTMLDivElement, any>(({ active, payload, label }, ref) => {
  if (!active || !payload?.length) return null;
  return (
    <div ref={ref} className="glass-card px-3 py-2 text-xs">
      <p className="font-mono text-foreground">{label}</p>
      <p className="font-mono text-primary">{payload[0].value}</p>
    </div>
  );
});
CustomTooltip.displayName = "CustomTooltip";
const DataVisualizations = ({ stats, headers, data, correlations }: DataVisualizationsProps) => {
  const numericCols = stats.filter((s) => s.type === "numeric");
  const categoricalCols = stats.filter((s) => s.type === "categorical");
  const [selectedNumeric, setSelectedNumeric] = useState(numericCols[0]?.name || "");

  const distributionData = selectedNumeric
    ? getDistributionData(data.map((row) => row[headers.indexOf(selectedNumeric)]))
    : [];

  return (
    <div className="space-y-6">
      {/* Distribution chart */}
      {numericCols.length > 0 && (
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Distribution</h3>
            <select
              value={selectedNumeric}
              onChange={(e) => setSelectedNumeric(e.target.value)}
              className="bg-secondary text-secondary-foreground text-xs rounded-lg px-3 py-1.5 border border-border/50 font-mono focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {numericCols.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={distributionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 20%, 16%)" />
              <XAxis dataKey="range" tick={{ fontSize: 10, fill: "hsl(215, 15%, 50%)" }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(215, 15%, 50%)" }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Top categorical */}
        {categoricalCols.slice(0, 2).map((col) => (
          <div key={col.name} className="glass-card p-5">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
              {col.name}
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={col.topValues}
                  dataKey="count"
                  nameKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {col.topValues?.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2 mt-2">
              {col.topValues?.slice(0, 5).map((v, i) => (
                <span key={v.value} className="text-xs font-mono px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                  {v.value}
                </span>
              ))}
            </div>
          </div>
        ))}

        {/* Correlations */}
        {correlations.length > 0 && (
          <div className="glass-card p-5 md:col-span-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Top Correlations</h3>
            <div className="space-y-3">
              {correlations.slice(0, 6).map((pair) => (
                <div key={`${pair.col1}-${pair.col2}`} className="flex items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground w-32 truncate">{pair.col1}</span>
                  <span className="text-muted-foreground text-xs">↔</span>
                  <span className="font-mono text-xs text-muted-foreground w-32 truncate">{pair.col2}</span>
                  <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.abs(pair.correlation) * 100}%`,
                        backgroundColor: pair.correlation > 0 ? "hsl(199, 89%, 48%)" : "hsl(340, 75%, 55%)",
                      }}
                    />
                  </div>
                  <span className={`font-mono text-xs font-bold ${pair.correlation > 0 ? "text-primary" : "text-destructive"}`}>
                    {pair.correlation.toFixed(3)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Outlier Summary */}
      {numericCols.some((c) => (c.outlierCount || 0) > 0) && (
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Outlier Detection (IQR Method)</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {numericCols
              .filter((c) => (c.outlierCount || 0) > 0)
              .map((col) => (
                <div key={col.name} className="bg-secondary/50 rounded-lg p-3 flex flex-col gap-1">
                  <span className="font-mono text-xs text-muted-foreground truncate">{col.name}</span>
                  <span className="text-lg font-bold font-mono text-[hsl(36,95%,56%)]">{col.outlierCount}</span>
                  <span className="text-[10px] text-muted-foreground">outliers detected</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DataVisualizations;
