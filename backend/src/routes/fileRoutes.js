const express = require('express');
const { param, body } = require('express-validator');
const {
  uploadFile,
  listFiles,
  getFileData,
  getFile,
  updateFile,
  deleteFile,
} = require('../controllers/fileController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { validate } = require('../middleware/validate');

const router = express.Router();

// All file routes require authentication
router.use(protect);

router.post('/upload', upload.single('file'), uploadFile);
router.get('/', listFiles);

const idCheck = [param('id').isMongoId().withMessage('Invalid file id'), validate];

router.get('/:id', idCheck, getFile);
router.get('/:id/data', idCheck, getFileData);
router.patch(
  '/:id',
  [
    param('id').isMongoId(),
    body('displayName').optional().isString().trim().isLength({ min: 1, max: 120 }),
    body('favorite').optional().isBoolean(),
  ],
  validate,
  updateFile
);
router.delete('/:id', idCheck, deleteFile);

module.exports = router;
