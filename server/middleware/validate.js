const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Wraps an array of express-validator validation chains.
 * Usage in routes:
 *   router.post('/register', validate(registerValidationRules), authController.register)
 *
 * Runs all validators, collects errors, and throws a single
 * ApiError(400) with a message array if any validation fails —
 * otherwise passes control to the next middleware/controller.
 */
const validate = (validations) => {
  return async (req, res, next) => {
    for (const validation of validations) {
      const result = await validation.run(req);
      if (!result.isEmpty()) break;
    }

    const errors = validationResult(req);

    if (errors.isEmpty()) {
      return next();
    }

    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return next(
      new ApiError(400, 'Validation failed', formattedErrors)
    );
  };
};

module.exports = validate;