const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createLogger } = require('./logger');
const logger = createLogger('auth');

// Hash password
const hashPassword = async (password) => {
  try {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  } catch (error) {
    logger.error('Error hashing password:', error);
    throw new Error('Password hashing failed');
  }
};

// Compare password
const comparePassword = async (password, hashedPassword) => {
  try {
    return await bcrypt.compare(password, hashedPassword);
  } catch (error) {
    logger.error('Error comparing passwords:', error);
    throw new Error('Password comparison failed');
  }
};

// Generate JWT
const generateToken = (userId, username, role) => {
  try {
    return jwt.sign(
      { id: userId, username, role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
  } catch (error) {
    logger.error('Error generating token:', error);
    throw new Error('Token generation failed');
  }
};

// Verify JWT
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    logger.error('Error verifying token:', error);
    throw new Error('Token verification failed');
  }
};

module.exports = {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken
};
