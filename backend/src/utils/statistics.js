/**
 * Pure statistical helpers used by the analytics engine.
 * All functions accept plain number arrays and ignore non-finite values.
 */

function clean(values) {
  return values.filter((v) => typeof v === 'number' && Number.isFinite(v));
}

function sum(values) {
  return clean(values).reduce((acc, v) => acc + v, 0);
}

function mean(values) {
  const nums = clean(values);
  return nums.length ? sum(nums) / nums.length : 0;
}

function median(values) {
  const nums = clean(values).sort((a, b) => a - b);
  if (!nums.length) return 0;
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
}

function mode(values) {
  const nums = clean(values);
  if (!nums.length) return null;
  const counts = new Map();
  let best = nums[0];
  let bestCount = 0;
  for (const n of nums) {
    const c = (counts.get(n) || 0) + 1;
    counts.set(n, c);
    if (c > bestCount) {
      best = n;
      bestCount = c;
    }
  }
  return bestCount > 1 ? best : null; // no repeats => no meaningful mode
}

function min(values) {
  const nums = clean(values);
  return nums.length ? Math.min(...nums) : 0;
}

function max(values) {
  const nums = clean(values);
  return nums.length ? Math.max(...nums) : 0;
}

function variance(values) {
  const nums = clean(values);
  if (nums.length < 2) return 0;
  const m = mean(nums);
  return nums.reduce((acc, v) => acc + (v - m) ** 2, 0) / (nums.length - 1);
}

function stdDev(values) {
  return Math.sqrt(variance(values));
}

function quantile(sortedNums, q) {
  if (!sortedNums.length) return 0;
  const pos = (sortedNums.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sortedNums[base + 1] !== undefined) {
    return sortedNums[base] + rest * (sortedNums[base + 1] - sortedNums[base]);
  }
  return sortedNums[base];
}

function quartiles(values) {
  const nums = clean(values).sort((a, b) => a - b);
  return {
    q1: quantile(nums, 0.25),
    q2: quantile(nums, 0.5),
    q3: quantile(nums, 0.75),
  };
}

/** IQR-based outlier detection. Returns the outlier values and fence bounds. */
function detectOutliers(values) {
  const nums = clean(values);
  if (nums.length < 4) return { outliers: [], lowerFence: 0, upperFence: 0 };
  const { q1, q3 } = quartiles(nums);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  return {
    outliers: nums.filter((v) => v < lowerFence || v > upperFence),
    lowerFence,
    upperFence,
  };
}

/**
 * Simple linear regression (least squares) over y values indexed 0..n-1.
 * Returns slope, intercept and a next-step prediction.
 */
function linearRegression(values) {
  const nums = clean(values);
  const n = nums.length;
  if (n < 2) return { slope: 0, intercept: nums[0] || 0, prediction: nums[0] || 0, r2: 0 };

  const xs = nums.map((_, i) => i);
  const meanX = mean(xs);
  const meanY = mean(nums);

  let ssXY = 0;
  let ssXX = 0;
  let ssYY = 0;
  for (let i = 0; i < n; i++) {
    ssXY += (xs[i] - meanX) * (nums[i] - meanY);
    ssXX += (xs[i] - meanX) ** 2;
    ssYY += (nums[i] - meanY) ** 2;
  }

  const slope = ssXX ? ssXY / ssXX : 0;
  const intercept = meanY - slope * meanX;
  const r2 = ssXX && ssYY ? (ssXY * ssXY) / (ssXX * ssYY) : 0;

  return { slope, intercept, prediction: slope * n + intercept, r2 };
}

/** Growth rate between the first and last non-zero value, as a percentage. */
function growthRate(values) {
  const nums = clean(values);
  if (nums.length < 2) return 0;
  const first = nums.find((v) => v !== 0);
  const last = nums[nums.length - 1];
  if (!first) return 0;
  return ((last - first) / Math.abs(first)) * 100;
}

/** Pearson correlation between two equally-indexed arrays. */
function correlation(a, b) {
  const pairs = [];
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (Number.isFinite(a[i]) && Number.isFinite(b[i])) pairs.push([a[i], b[i]]);
  }
  if (pairs.length < 2) return 0;
  const xs = pairs.map((p) => p[0]);
  const ys = pairs.map((p) => p[1]);
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (const [x, y] of pairs) {
    num += (x - mx) * (y - my);
    dx += (x - mx) ** 2;
    dy += (y - my) ** 2;
  }
  const den = Math.sqrt(dx * dy);
  return den ? num / den : 0;
}

/** Frequency map of raw values (any type), sorted by count desc. */
function frequencies(values) {
  const counts = new Map();
  for (const v of values) {
    if (v === null || v === undefined || v === '') continue;
    const key = String(v);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
}

/** Histogram bins (Sturges' rule) for chart rendering. */
function histogram(values, binCount) {
  const nums = clean(values);
  if (!nums.length) return [];
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  const bins = binCount || Math.max(1, Math.ceil(Math.log2(nums.length) + 1));
  if (lo === hi) return [{ range: `${lo}`, x0: lo, x1: hi, count: nums.length }];
  const width = (hi - lo) / bins;
  const result = Array.from({ length: bins }, (_, i) => ({
    x0: lo + i * width,
    x1: lo + (i + 1) * width,
    range: `${round(lo + i * width)} – ${round(lo + (i + 1) * width)}`,
    count: 0,
  }));
  for (const v of nums) {
    const idx = Math.min(bins - 1, Math.floor((v - lo) / width));
    result[idx].count++;
  }
  return result;
}

function round(n, places = 2) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

module.exports = {
  clean,
  sum,
  mean,
  median,
  mode,
  min,
  max,
  variance,
  stdDev,
  quartiles,
  detectOutliers,
  linearRegression,
  growthRate,
  correlation,
  frequencies,
  histogram,
  round,
};
