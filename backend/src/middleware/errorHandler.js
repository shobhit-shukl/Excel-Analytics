/**
 * Central error handler — keeps stack traces out of production responses.
 */
function errorHandler(err, req, res, next) {
  console.error(err);

  // Multer file-size error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: `File too large. Max size is ${process.env.MAX_FILE_SIZE_MB || 10}MB`,
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(422).json({ success: false, message: first.message });
  }

  // Duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: 'That value is already in use' });
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}

module.exports = errorHandler;
