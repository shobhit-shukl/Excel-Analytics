const stats = require('./statistics');

/**
 * Rule-based "AI" insight generator.
 * Takes the precomputed analytics payload and produces:
 *  - human-readable insights
 *  - business suggestions
 *  - a structured conclusion report
 *  - health / performance / data-quality scores
 *  - predictions, risks and opportunities
 */
function generateInsights(analytics, meta = {}) {
  const insights = buildInsights(analytics);
  const suggestions = buildSuggestions(analytics);
  const scores = buildScores(analytics);
  const risks = buildRisks(analytics, scores);
  const opportunities = buildOpportunities(analytics);
  const predictions = buildPredictions(analytics);
  const conclusion = buildConclusion(analytics, { insights, suggestions, scores, risks, opportunities, meta });

  return { insights, suggestions, scores, risks, opportunities, predictions, conclusion };
}

// ---------------------------------------------------------------- insights

function buildInsights(a) {
  const out = [];
  const { summary, numericStats, categoryStats, trends } = a;

  out.push({
    type: 'overview',
    title: 'Dataset overview',
    text: `The dataset contains ${fmt(summary.rowCount)} records across ${summary.columnCount} columns, of which ${summary.numericColumnCount} are numeric.`,
  });

  for (const s of numericStats.slice(0, 5)) {
    out.push({
      type: 'statistic',
      title: `${s.column} — key statistics`,
      text: `${s.column} ranges from ${fmt(s.min)} to ${fmt(s.max)} with an average of ${fmt(s.mean)}, a median of ${fmt(s.median)}${s.mode !== null ? `, a mode of ${fmt(s.mode)}` : ''} and a standard deviation of ${fmt(s.stdDev)} (variance ${fmt(s.variance)}).`,
    });
    if (s.outlierCount > 0) {
      out.push({
        type: 'outlier',
        title: `Outliers detected in ${s.column}`,
        text: `${s.outlierCount} outlier value${s.outlierCount === 1 ? '' : 's'} detected in "${s.column}" using the IQR method. Extreme values may skew averages.`,
      });
    }
    if (Math.abs(s.growthRate) >= 5) {
      out.push({
        type: 'growth',
        title: `${s.column} growth`,
        text: `"${s.column}" ${s.growthRate > 0 ? 'grew' : 'declined'} by ${fmt(Math.abs(s.growthRate))}% between the first and last records.`,
      });
    }
  }

  for (const c of categoryStats.slice(0, 3)) {
    const top = c.topValues[0];
    const bottom = c.topValues[c.topValues.length - 1];
    if (top) {
      out.push({
        type: 'category',
        title: `Top ${c.column}`,
        text: `"${top.value}" is the most frequent ${c.column} with ${fmt(top.count)} occurrences${bottom && bottom !== top ? `, while "${bottom.value}" appears least among the top values (${fmt(bottom.count)})` : ''}.`,
      });
    }
    if (c.rareValues.length) {
      out.push({
        type: 'rare',
        title: `Rare ${c.column} values`,
        text: `${c.rareValues.length} value${c.rareValues.length === 1 ? '' : 's'} in "${c.column}" appear only once (e.g. ${c.rareValues.slice(0, 3).map((v) => `"${v}"`).join(', ')}).`,
      });
    }
  }

  if (summary.missingValues > 0) {
    const cells = summary.rowCount * summary.columnCount;
    out.push({
      type: 'quality',
      title: 'Missing data',
      text: `${fmt(summary.missingValues)} missing values found (${fmt((summary.missingValues / cells) * 100)}% of all cells). Consider cleaning or imputing before drawing firm conclusions.`,
    });
  }
  if (summary.duplicateRows > 0) {
    out.push({
      type: 'quality',
      title: 'Duplicate records',
      text: `${fmt(summary.duplicateRows)} exact duplicate row${summary.duplicateRows === 1 ? '' : 's'} detected. Duplicates can inflate totals and averages.`,
    });
  }

  if (trends && trends.monthly.length >= 2) {
    const first = trends.monthly[0];
    const last = trends.monthly[trends.monthly.length - 1];
    const avg = stats.mean(trends.monthly.map((m) => m.total));
    const lowest = [...trends.monthly].sort((x, y) => x.total - y.total)[0];
    const highest = [...trends.monthly].sort((x, y) => y.total - x.total)[0];

    out.push({
      type: 'trend',
      title: 'Monthly trend',
      text: `Monthly ${trends.valueColumn} moved from ${fmt(first.total)} (${first.period}) to ${fmt(last.total)} (${last.period}); the overall trend is ${trends.regression.direction}.`,
    });
    out.push({
      type: 'trend',
      title: 'Best and worst months',
      text: `${highest.period} was the strongest month (${fmt(highest.total)}), while ${lowest.period} was the weakest (${fmt(lowest.total)}) against a monthly average of ${fmt(avg)}.`,
    });
    if (lowest.total < avg * 0.7) {
      out.push({
        type: 'alert',
        title: `Weak period: ${lowest.period}`,
        text: `${trends.valueColumn} in ${lowest.period} was ${fmt(((avg - lowest.total) / avg) * 100)}% below the monthly average — significantly lower than normal.`,
      });
    }
  }

  return out;
}

// ------------------------------------------------------------- suggestions

function buildSuggestions(a) {
  const out = [];
  const { summary, numericStats, categoryStats, trends } = a;

  for (const c of categoryStats.slice(0, 2)) {
    const total = c.topValues.reduce((acc, v) => acc + v.count, 0);
    const top = c.topValues[0];
    if (top && total) {
      const share = (top.count / summary.rowCount) * 100;
      if (share >= 30) {
        out.push(`"${top.value}" accounts for ${fmt(share)}% of records in "${c.column}" — heavy concentration. Diversifying beyond it would reduce dependency risk.`);
      } else {
        out.push(`"${top.value}" leads the "${c.column}" segment. Consider doubling down on what makes it successful.`);
      }
      const weakest = c.topValues[c.topValues.length - 1];
      if (weakest && weakest !== top) {
        out.push(`"${weakest.value}" underperforms within "${c.column}" and needs attention — investigate pricing, promotion or availability.`);
      }
    }
  }

  if (trends && trends.monthly.length >= 3) {
    if (trends.regression.direction === 'downward') {
      out.push(`${trends.valueColumn} shows a declining monthly trend. Review recent changes in pricing, marketing spend or seasonality before it compounds.`);
    } else if (trends.regression.direction === 'upward') {
      out.push(`${trends.valueColumn} is trending upward month over month. Ensure inventory and staffing can support continued growth.`);
    }
    const avg = stats.mean(trends.monthly.map((m) => m.total));
    const weak = trends.monthly.filter((m) => m.total < avg * 0.7);
    for (const w of weak.slice(0, 2)) {
      out.push(`${trends.valueColumn} in ${w.period} was significantly lower than average — investigate what happened in that period.`);
    }
  }

  for (const s of numericStats.slice(0, 3)) {
    if (s.stdDev > Math.abs(s.mean)) {
      out.push(`"${s.column}" is highly volatile (standard deviation exceeds the mean). Averages alone may be misleading; segment the data before deciding.`);
    }
    if (s.outlierCount > 0) {
      out.push(`Validate the ${s.outlierCount} outlier record${s.outlierCount === 1 ? '' : 's'} in "${s.column}" — they may be data-entry errors or genuinely exceptional cases worth studying.`);
    }
  }

  if (summary.missingValues > 0) {
    out.push('Fill or remove missing values before high-stakes reporting; incomplete rows weaken every downstream metric.');
  }
  if (summary.duplicateRows > 0) {
    out.push(`Remove the ${summary.duplicateRows} duplicate row${summary.duplicateRows === 1 ? '' : 's'} to avoid double counting in totals.`);
  }
  if (!out.length) {
    out.push('The dataset looks clean and stable. Keep collecting data at the same quality to enable stronger trend analysis.');
  }

  return out;
}

// ------------------------------------------------------------------ scores

function buildScores(a) {
  const { summary, numericStats, trends } = a;
  const cells = Math.max(1, summary.rowCount * summary.columnCount);

  // Data quality: penalize missing cells, duplicates and outliers
  const missingPenalty = Math.min(40, (summary.missingValues / cells) * 200);
  const dupePenalty = Math.min(30, (summary.duplicateRows / Math.max(1, summary.rowCount)) * 150);
  const outlierRatio =
    numericStats.length
      ? numericStats.reduce((acc, s) => acc + s.outlierCount / Math.max(1, s.count), 0) / numericStats.length
      : 0;
  const outlierPenalty = Math.min(20, outlierRatio * 100);
  const dataQuality = clampScore(100 - missingPenalty - dupePenalty - outlierPenalty);

  // Performance: based on growth rates of numeric columns
  const growths = numericStats.map((s) => s.growthRate);
  const avgGrowth = growths.length ? stats.mean(growths) : 0;
  const performance = clampScore(60 + avgGrowth / 2);

  // Trend contribution for overall health
  let trendScore = 60;
  if (trends) {
    trendScore = trends.regression.direction === 'upward' ? 80 : trends.regression.direction === 'downward' ? 40 : 60;
    trendScore += Math.min(15, Math.abs(trends.regression.r2) * 15);
  }

  const businessHealth = clampScore(dataQuality * 0.35 + performance * 0.35 + trendScore * 0.3);

  return {
    businessHealth: Math.round(businessHealth),
    performance: Math.round(performance),
    dataQuality: Math.round(dataQuality),
  };
}

function clampScore(n) {
  return Math.max(0, Math.min(100, n));
}

// ------------------------------------------------------------------- risks

function buildRisks(a, scores) {
  const out = [];
  const { summary, numericStats, trends, categoryStats } = a;

  if (scores.dataQuality < 70) out.push('Data quality is below acceptable levels — decisions made on this data carry elevated error risk.');
  if (trends && trends.regression.direction === 'downward') out.push(`Sustained downward trend in ${trends.valueColumn}; if it continues, expect roughly ${fmt(trends.regression.nextPeriodPrediction)} next period.`);
  for (const s of numericStats.slice(0, 3)) {
    if (s.stdDev > Math.abs(s.mean) * 1.5) out.push(`Extreme volatility in "${s.column}" makes forecasting unreliable.`);
  }
  const concentrated = categoryStats.find((c) => c.topValues[0] && c.topValues[0].count / Math.max(1, summary.rowCount) > 0.5);
  if (concentrated) out.push(`Over half of all records depend on a single "${concentrated.column}" value ("${concentrated.topValues[0].value}") — concentration risk.`);
  if (!out.length) out.push('No major risks detected from the current data.');
  return out;
}

// ---------------------------------------------------------- opportunities

function buildOpportunities(a) {
  const out = [];
  const { numericStats, categoryStats, trends } = a;

  if (trends && trends.regression.direction === 'upward') {
    out.push(`Momentum is positive — projected ${trends.valueColumn} of ~${fmt(trends.regression.nextPeriodPrediction)} next period creates room to invest in growth.`);
  }
  for (const c of categoryStats.slice(0, 2)) {
    const mid = c.topValues[Math.floor(c.topValues.length / 2)];
    if (mid) out.push(`"${mid.value}" in "${c.column}" is mid-tier — a targeted push could move it into the top segment.`);
  }
  for (const s of numericStats.slice(0, 2)) {
    if (s.growthRate > 10) out.push(`"${s.column}" is growing at ${fmt(s.growthRate)}% — scale the drivers behind it.`);
  }
  if (!out.length) out.push('Collect more time-based data to unlock trend and forecasting opportunities.');
  return out;
}

// ------------------------------------------------------------- predictions

function buildPredictions(a) {
  const { trends, numericStats } = a;
  const out = [];
  if (trends && trends.monthly.length >= 3) {
    out.push({
      metric: trends.valueColumn,
      period: 'next month',
      predictedValue: trends.regression.nextPeriodPrediction,
      direction: trends.regression.direction,
      confidence: trends.regression.r2 >= 0.6 ? 'high' : trends.regression.r2 >= 0.3 ? 'medium' : 'low',
    });
  }
  for (const s of numericStats.slice(0, 3)) {
    if (Math.abs(s.growthRate) >= 5) {
      out.push({
        metric: s.column,
        period: 'trajectory',
        predictedValue: stats.round(s.mean * (1 + s.growthRate / 100)),
        direction: s.growthRate > 0 ? 'upward' : 'downward',
        confidence: 'medium',
      });
    }
  }
  return out;
}

// -------------------------------------------------------------- conclusion

function buildConclusion(a, { insights, suggestions, scores, risks, opportunities, meta }) {
  const { summary, trends } = a;
  const name = meta.fileName || 'the uploaded dataset';

  return {
    executiveSummary:
      `Analysis of ${name} (${fmt(summary.rowCount)} records, ${summary.columnCount} columns) yields a business health score of ${scores.businessHealth}/100, ` +
      `a performance score of ${scores.performance}/100 and a data quality score of ${scores.dataQuality}/100.` +
      (trends ? ` The dominant trend in ${trends.valueColumn} is ${trends.regression.direction}.` : ''),
    keyFindings: insights.slice(0, 6).map((i) => i.text),
    businessInsights: insights.filter((i) => ['category', 'trend', 'growth'].includes(i.type)).map((i) => i.text),
    riskFactors: risks,
    growthOpportunities: opportunities,
    recommendations: suggestions.slice(0, 6),
    finalConclusion:
      scores.businessHealth >= 70
        ? 'Overall the data indicates a healthy position. Maintain current strategy while addressing the specific recommendations above, and keep monitoring the highlighted metrics monthly.'
        : scores.businessHealth >= 45
          ? 'The data shows a mixed picture. Prioritize the highest-impact recommendations, fix data quality gaps, and re-evaluate after the next reporting cycle.'
          : 'Warning signs dominate this dataset. Immediate action on the listed risks is advised, followed by close weekly monitoring of the key metrics.',
  };
}

// -------------------------------------------------------------------- misc

function fmt(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return String(n);
  return Math.abs(n) >= 1000 ? n.toLocaleString('en-US', { maximumFractionDigits: 0 }) : stats.round(n).toLocaleString('en-US');
}

module.exports = { generateInsights };
