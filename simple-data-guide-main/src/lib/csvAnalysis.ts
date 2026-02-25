export interface ColumnStats {
  name: string;
  type: 'numeric' | 'categorical' | 'datetime' | 'text';
  count: number;
  missing: number;
  missingPct: number;
  unique: number;
  // Numeric stats
  mean?: number;
  median?: number;
  std?: number;
  min?: number;
  max?: number;
  q1?: number;
  q3?: number;
  outlierCount?: number;
  // Categorical stats
  topValues?: { value: string; count: number }[];
}

export interface DatasetSummary {
  rows: number;
  columns: number;
  columnStats: ColumnStats[];
  totalMissing: number;
  totalMissingPct: number;
  duplicateRows: number;
}

export interface CorrelationPair {
  col1: string;
  col2: string;
  correlation: number;
}

function inferType(values: string[]): 'numeric' | 'categorical' | 'datetime' | 'text' {
  const nonEmpty = values.filter(v => v !== '' && v !== null && v !== undefined);
  if (nonEmpty.length === 0) return 'text';
  
  const numericCount = nonEmpty.filter(v => !isNaN(Number(v)) && v.trim() !== '').length;
  if (numericCount / nonEmpty.length > 0.8) return 'numeric';
  
  const dateCount = nonEmpty.filter(v => !isNaN(Date.parse(v)) && v.length > 4).length;
  if (dateCount / nonEmpty.length > 0.8) return 'datetime';
  
  const uniqueRatio = new Set(nonEmpty).size / nonEmpty.length;
  if (uniqueRatio < 0.5 || new Set(nonEmpty).size <= 20) return 'categorical';
  
  return 'text';
}

function getNumericValues(values: string[]): number[] {
  return values.filter(v => v !== '' && !isNaN(Number(v))).map(Number);
}

function median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function stdDev(values: number[], mean: number): number {
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function analyzeColumn(name: string, values: string[]): ColumnStats {
  const type = inferType(values);
  const missing = values.filter(v => v === '' || v === null || v === undefined).length;
  const nonEmpty = values.filter(v => v !== '' && v !== null && v !== undefined);
  
  const base: ColumnStats = {
    name,
    type,
    count: values.length,
    missing,
    missingPct: (missing / values.length) * 100,
    unique: new Set(nonEmpty).size,
  };

  if (type === 'numeric') {
    const nums = getNumericValues(values);
    if (nums.length > 0) {
      const sorted = [...nums].sort((a, b) => a - b);
      const m = nums.reduce((a, b) => a + b, 0) / nums.length;
      const q1Idx = Math.floor(sorted.length * 0.25);
      const q3Idx = Math.floor(sorted.length * 0.75);
      const q1 = sorted[q1Idx];
      const q3 = sorted[q3Idx];
      const iqr = q3 - q1;
      const lowerBound = q1 - 1.5 * iqr;
      const upperBound = q3 + 1.5 * iqr;
      
      base.mean = m;
      base.median = median(sorted);
      base.std = stdDev(nums, m);
      base.min = sorted[0];
      base.max = sorted[sorted.length - 1];
      base.q1 = q1;
      base.q3 = q3;
      base.outlierCount = nums.filter(v => v < lowerBound || v > upperBound).length;
    }
  }

  if (type === 'categorical') {
    const freq: Record<string, number> = {};
    nonEmpty.forEach(v => { freq[v] = (freq[v] || 0) + 1; });
    base.topValues = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([value, count]) => ({ value, count }));
  }

  return base;
}

export function analyzeDataset(headers: string[], data: string[][]): DatasetSummary {
  const columnStats = headers.map((header, i) => {
    const values = data.map(row => row[i] || '');
    return analyzeColumn(header, values);
  });

  const totalCells = headers.length * data.length;
  const totalMissing = columnStats.reduce((sum, col) => sum + col.missing, 0);

  // Duplicate detection
  const rowStrings = data.map(row => row.join('|||'));
  const uniqueRows = new Set(rowStrings).size;

  return {
    rows: data.length,
    columns: headers.length,
    columnStats,
    totalMissing,
    totalMissingPct: totalCells > 0 ? (totalMissing / totalCells) * 100 : 0,
    duplicateRows: data.length - uniqueRows,
  };
}

export function computeCorrelations(headers: string[], data: string[][], stats: ColumnStats[]): CorrelationPair[] {
  const numericCols = stats.filter(s => s.type === 'numeric').map(s => s.name);
  const pairs: CorrelationPair[] = [];

  for (let i = 0; i < numericCols.length; i++) {
    for (let j = i + 1; j < numericCols.length; j++) {
      const idx1 = headers.indexOf(numericCols[i]);
      const idx2 = headers.indexOf(numericCols[j]);
      
      const validPairs: [number, number][] = [];
      data.forEach(row => {
        const v1 = Number(row[idx1]);
        const v2 = Number(row[idx2]);
        if (!isNaN(v1) && !isNaN(v2) && row[idx1] !== '' && row[idx2] !== '') {
          validPairs.push([v1, v2]);
        }
      });

      if (validPairs.length < 3) continue;

      const mean1 = validPairs.reduce((s, p) => s + p[0], 0) / validPairs.length;
      const mean2 = validPairs.reduce((s, p) => s + p[1], 0) / validPairs.length;
      
      let num = 0, den1 = 0, den2 = 0;
      validPairs.forEach(([v1, v2]) => {
        const d1 = v1 - mean1;
        const d2 = v2 - mean2;
        num += d1 * d2;
        den1 += d1 * d1;
        den2 += d2 * d2;
      });

      const corr = den1 * den2 > 0 ? num / Math.sqrt(den1 * den2) : 0;
      pairs.push({ col1: numericCols[i], col2: numericCols[j], correlation: corr });
    }
  }

  return pairs.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
}

export function getDistributionData(values: string[], bins = 20): { range: string; count: number }[] {
  const nums = getNumericValues(values);
  if (nums.length === 0) return [];

  const min = Math.min(...nums);
  const max = Math.max(...nums);
  if (min === max) return [{ range: String(min), count: nums.length }];

  const binWidth = (max - min) / bins;
  const histogram: { range: string; count: number }[] = [];

  for (let i = 0; i < bins; i++) {
    const lo = min + i * binWidth;
    const hi = lo + binWidth;
    const count = nums.filter(v => v >= lo && (i === bins - 1 ? v <= hi : v < hi)).length;
    histogram.push({ range: `${lo.toFixed(1)}`, count });
  }

  return histogram;
}
