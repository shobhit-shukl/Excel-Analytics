const path = require('path');
const Dataset = require('../models/Dataset');
const { uploadBuffer, deleteAsset } = require('../config/cloudinary');
const { parseSpreadsheet } = require('../utils/excelParser');
const { computeAnalytics } = require('../utils/analyticsEngine');
const { generateInsights } = require('../utils/insightGenerator');

/**
 * POST /api/files/upload
 * Upload -> Cloudinary (raw) -> parse -> analytics -> insights -> save Dataset.
 */
async function uploadFile(req, res, next) {
  try {
    if (!req.file) {
      return res.status(422).json({ success: false, message: 'No file provided' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');

    // Parse first: reject unreadable files before paying for storage
    const parsed = parseSpreadsheet(req.file.buffer);
    const analytics = computeAnalytics(parsed.rows, parsed.columns);
    const insights = generateInsights(analytics, { fileName: req.file.originalname });

    // Store the original file on Cloudinary
    const stored = await uploadBuffer(req.file.buffer, req.file.originalname);

    const dataset = await Dataset.create({
      user: req.user._id,
      originalName: req.file.originalname,
      displayName: path.basename(req.file.originalname, path.extname(req.file.originalname)),
      fileType: ext,
      sizeBytes: req.file.size,
      cloudinaryUrl: stored.url,
      cloudinaryPublicId: stored.publicId,
      sheetName: parsed.sheetName,
      columns: parsed.columns,
      rowCount: parsed.rows.length,
      columnCount: parsed.columns.length,
      missingValues: analytics.summary.missingValues,
      duplicateRows: analytics.summary.duplicateRows,
      data: parsed.rows,
      analytics,
      insights,
    });

    res.status(201).json({
      success: true,
      message: parsed.truncated
        ? `File uploaded. Only the first ${parsed.rows.length} of ${parsed.totalRows} rows were stored for analysis.`
        : 'File uploaded and analyzed',
      file: toFileSummary(dataset),
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/files — list current user's uploads (no row data) */
async function listFiles(req, res, next) {
  try {
    const files = await Dataset.find({ user: req.user._id })
      .select('-data -analytics -insights')
      .sort('-createdAt');
    res.json({ success: true, files: files.map(toFileSummary) });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/files/:id/data — paginated / searchable / sortable row preview.
 * Query: page, limit, search, sortBy, sortDir, filterColumn, filterValue
 */
async function getFileData(req, res, next) {
  try {
    const dataset = await findOwned(req);
    if (!dataset) return res.status(404).json({ success: false, message: 'File not found' });

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    // Preview pages are small; chart building requests up to the full stored dataset
    const limit = Math.min(20000, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const { search, sortBy, filterColumn, filterValue } = req.query;
    const sortDir = req.query.sortDir === 'desc' ? -1 : 1;

    let rows = dataset.data;

    if (search) {
      const q = String(search).toLowerCase();
      rows = rows.filter((row) => Object.values(row).some((v) => v !== null && String(v).toLowerCase().includes(q)));
    }
    if (filterColumn && filterValue !== undefined && filterValue !== '') {
      const fv = String(filterValue).toLowerCase();
      rows = rows.filter((row) => row[filterColumn] !== null && String(row[filterColumn]).toLowerCase() === fv);
    }
    if (sortBy) {
      rows = [...rows].sort((a, b) => {
        const av = a[sortBy];
        const bv = b[sortBy];
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir;
        return String(av).localeCompare(String(bv)) * sortDir;
      });
    }

    const total = rows.length;
    const start = (page - 1) * limit;

    res.json({
      success: true,
      columns: dataset.columns,
      rows: rows.slice(start, start + limit),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/files/:id — file metadata + full analytics + insights */
async function getFile(req, res, next) {
  try {
    const dataset = await findOwned(req);
    if (!dataset) return res.status(404).json({ success: false, message: 'File not found' });
    res.json({
      success: true,
      file: toFileSummary(dataset),
      analytics: dataset.analytics,
      insights: dataset.insights,
    });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/files/:id — rename / toggle favorite */
async function updateFile(req, res, next) {
  try {
    const dataset = await findOwned(req);
    if (!dataset) return res.status(404).json({ success: false, message: 'File not found' });

    if (typeof req.body.displayName === 'string' && req.body.displayName.trim()) {
      dataset.displayName = req.body.displayName.trim().slice(0, 120);
    }
    if (typeof req.body.favorite === 'boolean') {
      dataset.favorite = req.body.favorite;
    }
    await dataset.save();
    res.json({ success: true, file: toFileSummary(dataset) });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/files/:id — remove Cloudinary asset + DB record */
async function deleteFile(req, res, next) {
  try {
    const dataset = await findOwned(req);
    if (!dataset) return res.status(404).json({ success: false, message: 'File not found' });

    // Best-effort remote delete; DB record is removed regardless
    try {
      await deleteAsset(dataset.cloudinaryPublicId);
    } catch (e) {
      console.warn('Cloudinary delete failed:', e.message);
    }
    await dataset.deleteOne();

    res.json({ success: true, message: 'File deleted' });
  } catch (err) {
    next(err);
  }
}

// -------------------------------------------------------------- helpers

function findOwned(req) {
  const query = { _id: req.params.id };
  // Admins may access any file; users only their own
  if (req.user.role !== 'admin') query.user = req.user._id;
  return Dataset.findOne(query);
}

function toFileSummary(d) {
  return {
    id: d._id,
    originalName: d.originalName,
    displayName: d.displayName,
    fileType: d.fileType,
    sizeBytes: d.sizeBytes,
    cloudinaryUrl: d.cloudinaryUrl,
    sheetName: d.sheetName,
    rowCount: d.rowCount,
    columnCount: d.columnCount,
    missingValues: d.missingValues,
    duplicateRows: d.duplicateRows,
    favorite: d.favorite,
    columns: d.columns,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

module.exports = { uploadFile, listFiles, getFileData, getFile, updateFile, deleteFile };
