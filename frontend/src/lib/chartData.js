/**
 * Data-shaping helpers that turn raw rows into chart-ready series.
 */

const MAX_SLICES = 8; // categorical palette size — extra categories fold into "Other"
const MAX_BARS = 20;

/** Group rows by X and sum numeric Y. Used by bar / pie / radar. */
export function aggregateByCategory(rows, xKey, yKey, limit = MAX_BARS) {
  const totals = new Map();
  for (const row of rows) {
    const key = row[xKey] === null || row[xKey] === undefined ? '(blank)' : String(row[xKey]);
    const value = Number(row[yKey]);
    if (!Number.isFinite(value)) continue;
    totals.set(key, (totals.get(key) || 0) + value);
  }
  const sorted = [...totals.entries()]
    .map(([name, value]) => ({ name, value: round(value) }))
    .sort((a, b) => b.value - a.value);

  if (sorted.length <= limit) return sorted;
  const kept = sorted.slice(0, limit - 1);
  const other = sorted.slice(limit - 1).reduce((acc, d) => acc + d.value, 0);
  return [...kept, { name: 'Other', value: round(other) }];
}

/** Pie data folds beyond the palette size, per the fixed-hue rule. */
export function pieData(rows, xKey, yKey) {
  return aggregateByCategory(rows, xKey, yKey, MAX_SLICES);
}

/** Ordered X→Y series for line / area charts. Aggregates duplicate X values. */
export function seriesData(rows, xKey, yKey) {
  const agg = new Map();
  for (const row of rows) {
    const x = row[xKey];
    const y = Number(row[yKey]);
    if (x === null || x === undefined || !Number.isFinite(y)) continue;
    const key = String(x);
    agg.set(key, (agg.get(key) || 0) + y);
  }
  const entries = [...agg.entries()].map(([name, value]) => ({ name, value: round(value) }));

  // Sort numerically when X is numeric, chronologically when it parses as a date
  const allNumeric = entries.every((e) => !Number.isNaN(Number(e.name)));
  const allDates = !allNumeric && entries.every((e) => !Number.isNaN(Date.parse(e.name)));
  if (allNumeric) entries.sort((a, b) => Number(a.name) - Number(b.name));
  else if (allDates) entries.sort((a, b) => Date.parse(a.name) - Date.parse(b.name));
  return entries.slice(0, 500);
}

/** Paired numeric points for scatter charts. */
export function scatterData(rows, xKey, yKey) {
  return rows
    .map((row) => ({ x: Number(row[xKey]), y: Number(row[yKey]) }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .slice(0, 2000);
}

/** Histogram bins (Sturges) for a numeric column. */
export function histogramData(rows, key) {
  const nums = rows.map((r) => Number(r[key])).filter(Number.isFinite);
  if (!nums.length) return [];
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  if (lo === hi) return [{ range: String(lo), count: nums.length }];
  const bins = Math.max(1, Math.ceil(Math.log2(nums.length) + 1));
  const width = (hi - lo) / bins;
  const result = Array.from({ length: bins }, (_, i) => ({
    range: `${round(lo + i * width)}–${round(lo + (i + 1) * width)}`,
    count: 0,
  }));
  for (const v of nums) {
    result[Math.min(bins - 1, Math.floor((v - lo) / width))].count++;
  }
  return result;
}

function round(n, places = 2) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}
