const logger = require('../utils/logger');
const ApiError = require('../utils/ApiError');

/**
 * Catch-all for unmatched routes. Placed after all defined routes.
 */
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Converts known error types (Mongoose validation, cast errors, duplicate keys)
 * into consistent ApiError instances before final handling.
 */
function errorConverter(err, req, res, next) {
  let error = err;

  if (!(error instanceof ApiError)) {
    // Mongoose validation error
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      error = new ApiError(400, 'Validation failed', messages);
    }
    // Mongoose invalid ObjectId cast
    else if (error.name === 'CastError') {
      error = new ApiError(400, `Invalid value for field '${error.path}': ${error.value}`);
    }
    // MongoDB duplicate key error
    else if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {}).join(', ');
      error = new ApiError(409, `Duplicate value for field(s): ${field}`);
    }
    // Fallback: unknown/unexpected error
    else {
      const statusCode = error.statusCode || 500;
      const message = error.message || 'Internal Server Error';
      error = new ApiError(statusCode, message);
      error.isOperational = false;
    }
  }

  next(error);
}

/**
 * Final error handler - sends a consistent JSON error response.
 */
function errorHandler(err, req, res, next) {
  const { statusCode = 500, message, details, isOperational } = err;

  if (!isOperational) {
    logger.error(`Unexpected error: ${err.stack || err.message}`);
  } else {
    logger.warn(`Handled error [${statusCode}]: ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
      ...(process.env.NODE_ENV === 'development' && !isOperational ? { stack: err.stack } : {})
    }
  });
}

module.exports = { notFoundHandler, errorConverter, errorHandler };
