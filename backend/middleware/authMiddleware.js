const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Extract JWT from HTTP-only cookie first, then Authorization Bearer header.
 */
const extractToken = (req) => {
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  return null;
};

/**
 * Protect API routes by verifying the signed JWT and loading the user record.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    res.status(401);
    throw new Error('Not authorized. Authentication token is missing.');
  }

  if (!process.env.JWT_SECRET) {
    res.status(500);
    throw new Error('Server authentication configuration is incomplete.');
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    res.status(401);
    throw new Error('Not authorized. User account no longer exists.');
  }

  req.user = user;
  next();
});

module.exports = { protect };
