const mongoose = require('mongoose');

/**
 * Dataset = one uploaded file + its parsed rows + precomputed analytics.
 * The raw file lives on Cloudinary; parsed rows live here so preview,
 * charts and insights never need to re-download or re-parse the file.
 */
const columnSchema = new mongoose.Schema(
  {
    name: String,
    type: { type: String, enum: ['numeric', 'string', 'date', 'boolean', 'mixed'] },
    missingCount: Number,
    uniqueCount: Number,
  },
  { _id: false }
);

const datasetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalName: { type: String, required: true },
    displayName: { type: String, required: true },
    fileType: { type: String, enum: ['xlsx', 'xls', 'csv'], required: true },
    sizeBytes: { type: Number, default: 0 },

    // Cloudinary storage
    cloudinaryUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true },

    sheetName: String,
    columns: [columnSchema],
    rowCount: { type: Number, default: 0 },
    columnCount: { type: Number, default: 0 },
    missingValues: { type: Number, default: 0 },
    duplicateRows: { type: Number, default: 0 },

    // Parsed rows (capped at parse time to keep documents within Mongo limits)
    data: { type: [mongoose.Schema.Types.Mixed], default: [] },

    // Precomputed analytics + generated insights (structure defined by analyticsEngine)
    analytics: { type: mongoose.Schema.Types.Mixed, default: {} },
    insights: { type: mongoose.Schema.Types.Mixed, default: {} },

    favorite: { type: Boolean, default: false },
  },
  { timestamps: true }
);

datasetSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Dataset', datasetSchema);
