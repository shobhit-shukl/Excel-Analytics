const Dataset = require('../models/Dataset');

/**
 * GET /api/analytics/dashboard
 * Aggregated stats across all of the current user's datasets,
 * powering the dashboard stat cards.
 */
async function getDashboard(req, res, next) {
  try {
    const datasets = await Dataset.find({ user: req.user._id })
      .select('displayName rowCount columnCount missingValues duplicateRows analytics.numericStats analytics.summary favorite createdAt fileType sizeBytes')
      .sort('-createdAt');

    let totalRecords = 0;
    let totalColumns = 0;
    let totalMissing = 0;
    let totalDuplicates = 0;
    const averages = [];
    let highest = null;
    let lowest = null;

    for (const d of datasets) {
      totalRecords += d.rowCount || 0;
      totalColumns += d.columnCount || 0;
      totalMissing += d.missingValues || 0;
      totalDuplicates += d.duplicateRows || 0;

      const numericStats = (d.analytics && d.analytics.numericStats) || [];
      for (const s of numericStats) {
        averages.push({ file: d.displayName, column: s.column, mean: s.mean });
        if (!highest || s.max > highest.value) highest = { file: d.displayName, column: s.column, value: s.max };
        if (!lowest || s.min < lowest.value) lowest = { file: d.displayName, column: s.column, value: s.min };
      }
    }

    res.json({
      success: true,
      stats: {
        totalRecords,
        totalColumns,
        uploadedFiles: datasets.length,
        missingValues: totalMissing,
        duplicateRows: totalDuplicates,
        averageValues: averages.slice(0, 8),
        highestValue: highest,
        lowestValue: lowest,
      },
      recentFiles: datasets.slice(0, 5).map((d) => ({
        id: d._id,
        displayName: d.displayName,
        fileType: d.fileType,
        rowCount: d.rowCount,
        favorite: d.favorite,
        createdAt: d.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/analytics/:id — full analytics payload for one dataset */
async function getFileAnalytics(req, res, next) {
  try {
    const query = { _id: req.params.id };
    if (req.user.role !== 'admin') query.user = req.user._id;

    const dataset = await Dataset.findOne(query).select('displayName columns analytics insights');
    if (!dataset) return res.status(404).json({ success: false, message: 'File not found' });

    res.json({
      success: true,
      displayName: dataset.displayName,
      columns: dataset.columns,
      analytics: dataset.analytics,
      insights: dataset.insights,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard, getFileAnalytics };
