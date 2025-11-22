const User = require('../models/user');
const { hashPassword, comparePassword, generateToken } = require('../utils/auth');
const { AppError } = require('../utils/errorHandler');
const { createLogger } = require('../utils/logger');
const logger = createLogger('auth-controller');

// Register user
const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    
    if (existingUser) {
      return next(new AppError('User with this email or username already exists', 400));
    }
    
    // Hash password
    const hashedPassword = await hashPassword(password);
    
    // Create new user
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      role: 'user',
      usageLimits: {
        isUnlimited: false,
        tokensLeft: 100000,
        requestsPerDay: 100
      }
    });
    
    await newUser.save();
    
    // Generate token
    const token = generateToken(newUser._id, newUser.username, newUser.role);
    
    // Send response
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (error) {
    logger.error('Registration error:', error);
    next(new AppError('Registration failed', 500));
  }
};

// Login user
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Check if user exists
    const user = await User.findOne({ email });
    
    if (!user) {
      return next(new AppError('Invalid credentials', 401));
    }
    
    // Check password
    const isMatch = await comparePassword(password, user.password);
    
    if (!isMatch) {
      return next(new AppError('Invalid credentials', 401));
    }
    
    // Update last login
    user.lastLogin = Date.now();
    await user.save();
    
    // Generate token
    const token = generateToken(user._id, user.username, user.role);
    
    // Send response
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    logger.error('Login error:', error);
    next(new AppError('Login failed', 500));
  }
};

// Get current user
const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    logger.error('Get user error:', error);
    next(new AppError('Failed to get user information', 500));
  }
};

module.exports = {
  register,
  login,
  getCurrentUser
};
