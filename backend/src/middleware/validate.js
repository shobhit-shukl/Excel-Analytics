const { validationResult } = require('express-validator');

/**
 * Collect express-validator results; respond 422 with the first error
 * per field if any validation failed.
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  next();
}

module.exports = { validate };
