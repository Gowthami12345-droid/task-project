const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/token');

/**
 * Protects a route: requires a valid JWT, either from the httpOnly cookie
 * (preferred, set automatically by the browser) or an Authorization: Bearer
 * header (useful for non-browser clients like Postman/mobile).
 * On success, attaches the authenticated user to req.user.
 */
async function protect(req, res, next) {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new ApiError(401, 'Not authenticated. Please log in.');
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      throw new ApiError(401, 'Invalid or expired session. Please log in again.');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new ApiError(401, 'The user for this session no longer exists.');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { protect };
