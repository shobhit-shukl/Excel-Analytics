const multer = require('multer');
const path = require('path');

const MAX_MB = Number(process.env.MAX_FILE_SIZE_MB || 10);

const ALLOWED_EXTENSIONS = ['.xlsx', '.xls', '.csv'];
const ALLOWED_MIMETYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-excel', // .xls
  'text/csv',
  'application/csv',
  'text/plain', // some browsers send csv as text/plain
];

/**
 * Memory storage: files go straight to Cloudinary from the buffer,
 * nothing is ever written to local disk.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext) || !ALLOWED_MIMETYPES.includes(file.mimetype)) {
      return cb(new Error('Only .xlsx, .xls and .csv files are allowed'));
    }
    cb(null, true);
  },
});

module.exports = { upload };
