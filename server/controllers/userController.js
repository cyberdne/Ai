const User = require('../models/user');
const { hashPassword } = require('../utils/auth');
const { AppError } = require('../utils/errorHandler');
const { createLogger } = require('../utils/logger');
const logger = createLogger('user-controller');

// Get all users (admin only)
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password');
    
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    logger.error('Get all users error:', error);
    next(new AppError('Failed to retrieve users', 500));
  }
};

// Get user by ID
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error('Get user by ID error:', error);
    next(new AppError('Failed to retrieve user', 500));
  }
};

// Update user
const updateUser = async (req, res, next) => {
  try {
    const { username, email } = req.body;
    
    // Check if user trying to update is current user or admin
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return next(new AppError('Not authorized to update this user', 403));
    }
    
    // Find user and update
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { username, email },
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!updatedUser) {
      return next(new AppError('User not found', 404));
    }
    
    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser
    });
  } catch (error) {
    logger.error('Update user error:', error);
    next(new AppError('Failed to update user', 500));
  }
};

// Update user password
const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    // Check if user trying to update is current user or admin
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return next(new AppError('Not authorized to update this user password', 403));
    }
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    // Only check current password if it's not an admin updating another user
    if (req.user.role !== 'admin' || req.user._id.toString() === req.params.id) {
      // Verify current password
      const isMatch = await comparePassword(currentPassword, user.password);
      
      if (!isMatch) {
        return next(new AppError('Current password is incorrect', 401));
      }
    }
    
    // Hash new password
    user.password = await hashPassword(newPassword);
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    logger.error('Update password error:', error);
    next(new AppError('Failed to update password', 500));
  }
};

// Update user limits
const updateUserLimits = async (req, res, next) => {
  try {
    const { isUnlimited, tokensLeft, requestsPerDay } = req.body;
    
    // Only admin can update limits
    if (req.user.role !== 'admin') {
      return next(new AppError('Only admin can update user limits', 403));
    }
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    // Update limits
    user.usageLimits = {
      isUnlimited: isUnlimited !== undefined ? isUnlimited : user.usageLimits.isUnlimited,
      tokensLeft: tokensLeft !== undefined ? tokensLeft : user.usageLimits.tokensLeft,
      requestsPerDay: requestsPerDay !== undefined ? requestsPerDay : user.usageLimits.requestsPerDay,
      resetDate: user.usageLimits.resetDate
    };
    
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'User limits updated successfully',
      data: user.usageLimits
    });
  } catch (error) {
    logger.error('Update user limits error:', error);
    next(new AppError('Failed to update user limits', 500));
  }
};

// Delete user (admin only)
const deleteUser = async (req, res, next) => {
  try {
    // Only admin can delete users
    if (req.user.role !== 'admin') {
      return next(new AppError('Only admin can delete users', 403));
    }
    
    const user = await User.findByIdAndDelete(req.params.id);
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    logger.error('Delete user error:', error);
    next(new AppError('Failed to delete user', 500));
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  updatePassword,
  updateUserLimits,
  deleteUser
};
