const jwt = require('jsonwebtoken');

/**
 * Generates a signed JWT containing the user's ID as payload.
 * The token is verified later by the auth middleware to identify
 * the requesting user on protected routes.
 *
 * @param {string} userId - MongoDB ObjectId of the user (as string)
 * @returns {string} Signed JWT
 */
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

module.exports = generateToken;