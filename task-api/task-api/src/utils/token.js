const jwt = require('jsonwebtoken');

/**
 * Signs a JWT containing the user's id.
 * Expiry is configurable via JWT_EXPIRES_IN (defaults to 7 days).
 */
function signToken(userId) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables.');
  }
  return jwt.sign({ sub: userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

function verifyToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables.');
  }
  return jwt.verify(token, secret);
}

/**
 * Sets the JWT as an httpOnly cookie on the response.
 * httpOnly means client-side JS cannot read it (mitigates XSS token theft).
 *
 * `secure` (cookie only sent over HTTPS) defaults to on in production, but
 * can be overridden with COOKIE_SECURE=false -- needed when running behind
 * Docker/Nginx on plain HTTP (e.g. http://localhost), where NODE_ENV is
 * "production" but there's no TLS. Browsers silently drop `secure` cookies
 * over HTTP, which would otherwise break login in that exact setup.
 */
function isSecureCookie() {
  if (process.env.COOKIE_SECURE !== undefined) {
    return process.env.COOKIE_SECURE === 'true';
  }
  return process.env.NODE_ENV === 'production';
}

function setTokenCookie(res, token) {
  const secure = isSecureCookie();
  res.cookie('token', token, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days, in ms
  });
}

function clearTokenCookie(res) {
  const secure = isSecureCookie();
  res.clearCookie('token', {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax'
  });
}

module.exports = { signToken, verifyToken, setTokenCookie, clearTokenCookie };
