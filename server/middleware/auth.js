const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errorHandler');
const User = require('../models/user');
const { createLogger } = require('../utils/logger');
const logger = createLogger('auth-middleware');

// Middleware to authenticate user
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return next(new AppError('Authentication token is required', 401));
    }
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Find user by id
    const user = await User.findById(decoded.id);
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    // Add user to request object
    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401));
    } else if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401));
    }
    
    next(new AppError('Authentication failed', 401));
  }
};

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    next(new AppError('Access denied. Admin privileges required', 403));
  }
};

// Middleware to check usage limits
const checkUsageLimits = async (req, res, next) => {
  try {
    const { user } = req;
    
    // Skip check for unlimited users
    if (user.usageLimits.isUnlimited) {
      return next();
    }
    
    // Check tokens left
    if (user.usageLimits.tokensLeft <= 0) {
      return next(new AppError('You have exhausted your token limit. Please upgrade your plan.', 403));
    }
    
    // Check if we need to reset daily requests (if it's a new day)
    const lastReset = new Date(user.usageLimits.resetDate);
    const now = new Date();
    
    if (lastReset.getDate() !== now.getDate() || 
        lastReset.getMonth() !== now.getMonth() || 
        lastReset.getFullYear() !== now.getFullYear()) {
      
      // Reset daily request count
      user.usageLimits.requestsPerDay = user.usageLimits.maxRequestsPerDay || 100;
      user.usageLimits.resetDate = now;
      await user.save();
    }
    
    // Check daily request limit
    if (user.usageLimits.requestsPerDay <= 0) {
      return next(new AppError('You have reached the daily request limit. Please try again tomorrow.', 429));
    }
    
    // Decrement request count
    user.usageLimits.requestsPerDay -= 1;
    await user.save();
    
    next();
  } catch (error) {
    logger.error('Error checking usage limits:', error);
    next(new AppError('Failed to check usage limits', 500));
  }
};

module.exports = {
  authenticate,
  isAdmin,
  checkUsageLimits
};
