const express = require('express');
const { param } = require('express-validator');
const { getDashboard, getFileAnalytics } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboard);
router.get('/:id', [param('id').isMongoId().withMessage('Invalid file id')], validate, getFileAnalytics);

module.exports = router;
