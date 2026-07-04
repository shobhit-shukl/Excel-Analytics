/**
 * Chart color system — validated categorical palette (dataviz reference).
 * Hues are assigned in fixed order by series index, never cycled:
 * more than 8 series must be folded into "Other" by the caller.
 */
export const SERIES_LIGHT = ['#2a78d6', '#1baf7a', '#eda100', '#008300', '#4a3aa7', '#e34948', '#e87ba4', '#eb6834'];
export const SERIES_DARK = ['#3987e5', '#199e70', '#c98500', '#008300', '#9085e9', '#e66767', '#d55181', '#d95926'];

/** Sequential blue ramp (light→dark) for heatmap magnitude. */
export const SEQUENTIAL = ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#1c5cab', '#104281'];

/** Diverging blue↔red for correlation heatmaps (negative ↔ positive). */
export const DIVERGING_NEG = ['#104281', '#2a78d6', '#86b6ef', '#cde2fb'];
export const DIVERGING_POS = ['#f7d4d4', '#e88a89', '#d03b3b', '#8f1f1f'];

export function getSeriesColors(isDark) {
  return isDark ? SERIES_DARK : SERIES_LIGHT;
}

export function seriesColor(index, isDark) {
  const palette = getSeriesColors(isDark);
  return palette[Math.min(index, palette.length - 1)];
}

/** Map a correlation value (-1..1) to a diverging color with a neutral midpoint. */
export function correlationColor(value, isDark) {
  const neutral = isDark ? '#383835' : '#f0efec';
  if (value === null || value === undefined || Math.abs(value) < 0.05) return neutral;
  const arm = value > 0 ? DIVERGING_POS : DIVERGING_NEG.slice().reverse();
  const idx = Math.min(arm.length - 1, Math.floor(Math.abs(value) * arm.length));
  return arm[idx];
}

/** Map a 0..1 magnitude to the sequential ramp. */
export function sequentialColor(t) {
  const idx = Math.min(SEQUENTIAL.length - 1, Math.max(0, Math.floor(t * SEQUENTIAL.length)));
  return SEQUENTIAL[idx];
}
