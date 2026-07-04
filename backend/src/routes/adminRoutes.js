const express = require('express');
const { param } = require('express-validator');
const {
  listUsers,
  deleteUser,
  listAllFiles,
  deleteAnyFile,
  platformAnalytics,
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');
const { validate } = require('../middleware/validate');

const router = express.Router();

// All admin routes require an authenticated admin
router.use(protect, adminOnly);

router.get('/users', listUsers);
router.delete('/users/:id', [param('id').isMongoId()], validate, deleteUser);
router.get('/files', listAllFiles);
router.delete('/files/:id', [param('id').isMongoId()], validate, deleteAnyFile);
router.get('/analytics', platformAnalytics);

module.exports = router;
