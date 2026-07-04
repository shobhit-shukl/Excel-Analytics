const User = require('../models/User');
const Dataset = require('../models/Dataset');
const { deleteAsset } = require('../config/cloudinary');

/** GET /api/admin/users — all users with per-user upload stats */
async function listUsers(req, res, next) {
  try {
    const users = await User.find().sort('-createdAt');
    const usage = await Dataset.aggregate([
      { $group: { _id: '$user', files: { $sum: 1 }, bytes: { $sum: '$sizeBytes' }, rows: { $sum: '$rowCount' } } },
    ]);
    const usageByUser = Object.fromEntries(usage.map((u) => [String(u._id), u]));

    res.json({
      success: true,
      users: users.map((u) => ({
        ...u.toSafeJSON(),
        lastLoginAt: u.lastLoginAt,
        files: usageByUser[String(u._id)]?.files || 0,
        storageBytes: usageByUser[String(u._id)]?.bytes || 0,
        totalRows: usageByUser[String(u._id)]?.rows || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/admin/users/:id — remove a user and all their files */
async function deleteUser(req, res, next) {
  try {
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Clean up Cloudinary assets before removing DB records
    const datasets = await Dataset.find({ user: user._id }).select('cloudinaryPublicId');
    await Promise.allSettled(datasets.map((d) => deleteAsset(d.cloudinaryPublicId)));
    await Dataset.deleteMany({ user: user._id });
    await user.deleteOne();

    res.json({ success: true, message: 'User and their files deleted' });
  } catch (err) {
    next(err);
  }
}

/** GET /api/admin/files — all uploaded files across users */
async function listAllFiles(req, res, next) {
  try {
    const files = await Dataset.find()
      .select('-data -analytics -insights')
      .populate('user', 'name email')
      .sort('-createdAt');

    res.json({
      success: true,
      files: files.map((d) => ({
        id: d._id,
        displayName: d.displayName,
        originalName: d.originalName,
        fileType: d.fileType,
        sizeBytes: d.sizeBytes,
        rowCount: d.rowCount,
        owner: d.user ? { id: d.user._id, name: d.user.name, email: d.user.email } : null,
        createdAt: d.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/admin/files/:id — delete any user's file */
async function deleteAnyFile(req, res, next) {
  try {
    const dataset = await Dataset.findById(req.params.id);
    if (!dataset) return res.status(404).json({ success: false, message: 'File not found' });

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

/** GET /api/admin/analytics — platform-wide usage stats */
async function platformAnalytics(req, res, next) {
  try {
    const [userCount, fileCount, storage, uploadsByDay] = await Promise.all([
      User.countDocuments(),
      Dataset.countDocuments(),
      Dataset.aggregate([{ $group: { _id: null, bytes: { $sum: '$sizeBytes' }, rows: { $sum: '$rowCount' } } }]),
      Dataset.aggregate([
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),
    ]);

    res.json({
      success: true,
      analytics: {
        totalUsers: userCount,
        totalFiles: fileCount,
        storageBytes: storage[0]?.bytes || 0,
        totalRows: storage[0]?.rows || 0,
        uploadsByDay: uploadsByDay.map((d) => ({ date: d._id, count: d.count })),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, deleteUser, listAllFiles, deleteAnyFile, platformAnalytics };
