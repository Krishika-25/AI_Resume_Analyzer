/**
 * Standard success response wrapper.
 * Ensures every successful API response has a consistent shape:
 * { success, statusCode, message, data }
 * This makes frontend response handling predictable and uniform.
 */
class ApiResponse {
  constructor(statusCode, data = null, message = 'Success') {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }
}

module.exports = ApiResponse;