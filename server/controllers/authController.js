const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await User.create({ name, email, password });

  const token = generateToken(user._id.toString());

  res.status(201).json(
    new ApiResponse(
      201,
      {
        user: user.toSafeObject(),
        token,
      },
      'Account created successfully'
    )
  );
});

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate a user and return a JWT
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Explicitly select password since schema has select: false
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const token = generateToken(user._id.toString());

  res.status(200).json(
    new ApiResponse(
      200,
      {
        user: user.toSafeObject(),
        token,
      },
      'Logged in successfully'
    )
  );
});

/**
 * @route   POST /api/auth/logout
 * @desc    Log out the current user
 * @access  Private
 * @note    Since JWTs are stateless and stored client-side (not in
 *          httpOnly cookies in this implementation), logout is handled
 *          primarily by the client deleting the token. This endpoint
 *          exists for a consistent API contract and to support future
 *          server-side token blacklisting if needed.
 */
const logout = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

/**
 * @route   GET /api/auth/me
 * @desc    Get the currently authenticated user's profile
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  // req.user is attached by the `protect` middleware
  res.status(200).json(
    new ApiResponse(200, { user: req.user.toSafeObject() }, 'User profile fetched')
  );
});

module.exports = { register, login, logout, getMe };