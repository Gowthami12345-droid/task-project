const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { signToken, setTokenCookie, clearTokenCookie } = require('../utils/token');

/**
 * POST /api/auth/signup
 */
async function signup(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email: email?.toLowerCase().trim() });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const user = await User.create({ name, email, password });

    const token = signToken(user._id);
    setTokenCookie(res, token);

    logger.info(`New user signed up: ${user.email}`);
    res.status(201).json({ success: true, data: user, token });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required.');
    }

    // Explicitly select password since the schema hides it by default.
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    // Same generic message whether the email or password is wrong -- avoids
    // revealing which emails are registered (a common security pitfall).
    if (!user || !(await user.comparePassword(password))) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const token = signToken(user._id);
    setTokenCookie(res, token);

    const safeUser = user.toObject();
    delete safeUser.password;

    logger.info(`User logged in: ${user.email}`);
    res.status(200).json({ success: true, data: { ...safeUser, id: user._id }, token });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(req, res, next) {
  try {
    clearTokenCookie(res);
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user. Requires the `protect` middleware.
 */
async function me(req, res, next) {
  try {
    res.status(200).json({ success: true, data: req.user });
  } catch (err) {
    next(err);
  }
}

module.exports = { signup, login, logout, me };
