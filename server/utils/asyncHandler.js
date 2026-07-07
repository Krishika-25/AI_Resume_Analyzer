/**
 * Wraps an async Express route handler so that any rejected promise
 * or thrown error inside it is automatically passed to next(err),
 * routing it to the centralized error-handling middleware.
 *
 * Without this, every controller would need its own try/catch block
 * that manually calls next(err) — this eliminates that repetition.
 *
 * Usage:
 *   router.post('/login', asyncHandler(authController.login));
 */
const asyncHandler = (requestHandler) => {
  return (req, res, next) => {
    Promise.resolve(requestHandler(req, res, next)).catch((err) => next(err));
  };
};

module.exports = asyncHandler;