const ApiError = require('../utils/ApiError');

/**
 * Converts known error types (Mongoose, Multer, JWT, etc.)
 * into a consistent ApiError shape before final formatting.
 */
const normalizeError = (err) => {
  // Already a well-formed ApiError — pass through
  if (err instanceof ApiError) return err;

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return new ApiError(400, 'Validation failed', errors);
  }

  // Mongoose duplicate key error (e.g. duplicate email)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return new ApiError(409, `${field} already exists`);
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    return new ApiError(400, `Invalid ${err.path}: ${err.value}`);
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    const messages = {
      LIMIT_FILE_SIZE: 'File is too large',
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field',
    };
    return new ApiError(400, messages[err.code] || `File upload error: ${err.message}`);
  }

  // JWT errors (fallback — most are caught in auth middleware already)
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return new ApiError(401, 'Invalid or expired token');
  }

  // Unknown/unexpected error
  return new ApiError(500, err.message || 'Internal Server Error');
};

/**
 * Global error-handling middleware.
 * Must be registered LAST in app.js, after all routes.
 */
const errorHandler = (err, req, res, next) => {
  const normalized = normalizeError(err);

  if (process.env.NODE_ENV === 'development') {
    console.error('❌ Error:', {
      message: normalized.message,
      statusCode: normalized.statusCode,
      stack: err.stack,
    });
  }

  res.status(normalized.statusCode || 500).json({
    success: false,
    statusCode: normalized.statusCode || 500,
    message: normalized.message,
    errors: normalized.errors || [],
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

/**
 * Handles requests to undefined routes (404).
 * Registered right before errorHandler in app.js.
 */
const notFound = (req, res, next) => {
  const error = ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`);
  next(error);
};

module.exports = { errorHandler, notFound };