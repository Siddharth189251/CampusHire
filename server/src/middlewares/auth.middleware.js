import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

/**
 * Reads HS256 JWT strictly from httpOnly cookie `token` (no header/localStorage fallback),
 * verifies it, and attaches the sanitized user document (without passwordHash) to req.user.
 */
export async function verifyToken(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in.',
    });
  }

  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    const err = new Error('JWT_SECRET is not configured on the server.');
    err.statusCode = 500;
    return next(err);
  }

  try {
    const decoded = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is unavailable. Please try again shortly.',
      });
    }

    const user = await User.findById(decoded.userId).select('-passwordHash');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session. User account no longer exists.',
      });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}

export default verifyToken;
