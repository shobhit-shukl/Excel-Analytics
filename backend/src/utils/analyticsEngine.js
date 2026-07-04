const stats = require('./statistics');
const { numericValues } = require('./excelParser');

/**
 * Compute the full analytics payload for a parsed dataset.
 * Runs once at upload time; the result is stored on the Dataset document.
 *
 * @param {object[]} rows    - parsed data rows
 * @param {object[]} columns - column metadata from the parser
 */
function computeAnalytics(rows, columns) {
  const numericCols = columns.filter((c) => c.type === 'numeric');
  const categoryCols = columns.filter((c) => c.type === 'string' && c.uniqueCount <= Math.max(30, rows.length * 0.5));
  const dateCols = columns.filter((c) => c.type === 'date');

  // ---- Per-numeric-column statistics ----
  const numericStats = numericCols.map((col) => {
    const values = numericValues(rows, col.name);
    const { q1, q2, q3 } = stats.quartiles(values);
    const outlierInfo = stats.detectOutliers(values);
    return {
      column: col.name,
      count: values.length,
      sum: stats.round(stats.sum(values)),
      mean: stats.round(stats.mean(values)),
      median: stats.round(stats.median(values)),
      mode: stats.mode(values),
      min: stats.min(values),
      max: stats.max(values),
      variance: stats.round(stats.variance(values)),
      stdDev: stats.round(stats.stdDev(values)),
      q1: stats.round(q1),
      q3: stats.round(q3),
      growthRate: stats.round(stats.growthRate(values)),
      outlierCount: outlierInfo.outliers.length,
      outliers: outlierInfo.outliers.slice(0, 20),
      histogram: stats.histogram(values),
      boxPlot: {
        min: stats.min(values),
        q1: stats.round(q1),
        median: stats.round(q2),
        q3: stats.round(q3),
        max: stats.max(values),
        outliers: outlierInfo.outliers.slice(0, 20),
      },
    };
  });

  // ---- Categorical frequency analysis ----
  const categoryStats = categoryCols.slice(0, 8).map((col) => {
    const freq = stats.frequencies(rows.map((r) => r[col.name]));
    return {
      column: col.name,
      topValues: freq.slice(0, 10),
      rareValues: freq.filter((f) => f.count === 1).slice(0, 10).map((f) => f.value),
      distinctCount: freq.length,
    };
  });

  // ---- Correlation matrix (up to 8 numeric columns) ----
  const corrCols = numericCols.slice(0, 8).map((c) => c.name);
  const seriesByCol = Object.fromEntries(
    corrCols.map((name) => [name, rows.map((r) => (typeof r[name] === 'number' ? r[name] : Number(r[name])))])
  );
  const correlationMatrix = corrCols.map((a) => ({
    column: a,
    values: corrCols.map((b) => ({ column: b, value: stats.round(stats.correlation(seriesByCol[a], seriesByCol[b])) })),
  }));

  // ---- Missing values / duplicates ----
  const missingValues = columns.reduce((acc, c) => acc + (c.missingCount || 0), 0);
  const duplicateRows = countDuplicates(rows);

  // ---- Time trends (first date column vs first numeric column) ----
  const trends = dateCols.length && numericCols.length
    ? computeTrends(rows, dateCols[0].name, numericCols[0].name)
    : null;

  // ---- Top/bottom records by the "primary" numeric column (largest sum) ----
  const primary = [...numericStats].sort((a, b) => Math.abs(b.sum) - Math.abs(a.sum))[0] || null;
  let topRecords = [];
  let bottomRecords = [];
  if (primary) {
    const sorted = [...rows].sort((a, b) => (Number(b[primary.column]) || 0) - (Number(a[primary.column]) || 0));
    topRecords = sorted.slice(0, 10);
    bottomRecords = sorted.slice(-10).reverse();
  }

  return {
    summary: {
      rowCount: rows.length,
      columnCount: columns.length,
      numericColumnCount: numericCols.length,
      missingValues,
      duplicateRows,
      primaryNumericColumn: primary ? primary.column : null,
    },
    numericStats,
    categoryStats,
    correlationMatrix,
    trends,
    topRecords,
    bottomRecords,
  };
}

/** Count exact duplicate rows using a JSON fingerprint. */
function countDuplicates(rows) {
  const seen = new Set();
  let dupes = 0;
  for (const row of rows) {
    const key = JSON.stringify(row, Object.keys(row).sort());
    if (seen.has(key)) dupes++;
    else seen.add(key);
  }
  return dupes;
}

/**
 * Aggregate a numeric column by month and quarter of a date column,
 * and fit a regression over the monthly series for trend prediction.
 */
function computeTrends(rows, dateCol, valueCol) {
  const monthly = new Map();
  const quarterly = new Map();

  for (const row of rows) {
    const d = new Date(row[dateCol]);
    const v = Number(row[valueCol]);
    if (Number.isNaN(d.getTime()) || !Number.isFinite(v)) continue;

    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const quarterKey = `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;
    monthly.set(monthKey, (monthly.get(monthKey) || 0) + v);
    quarterly.set(quarterKey, (quarterly.get(quarterKey) || 0) + v);
  }

  const monthlySeries = [...monthly.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([period, total]) => ({ period, total: stats.round(total) }));
  const quarterlySeries = [...quarterly.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([period, total]) => ({ period, total: stats.round(total) }));

  const regression = stats.linearRegression(monthlySeries.map((m) => m.total));

  return {
    dateColumn: dateCol,
    valueColumn: valueCol,
    monthly: monthlySeries,
    quarterly: quarterlySeries,
    regression: {
      slope: stats.round(regression.slope, 4),
      r2: stats.round(regression.r2, 4),
      nextPeriodPrediction: stats.round(Math.max(0, regression.prediction)),
      direction: regression.slope > 0 ? 'upward' : regression.slope < 0 ? 'downward' : 'flat',
    },
  };
}

module.exports = { computeAnalytics };
