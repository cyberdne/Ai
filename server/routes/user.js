const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, isAdmin } = require('../middleware/auth');

// Get all users (admin only)
router.get('/', authenticate, isAdmin, userController.getAllUsers);

// Get user by ID
router.get('/:id', authenticate, userController.getUserById);

// Update user
router.put('/:id', authenticate, userController.updateUser);

// Update user password
router.put('/:id/password', authenticate, userController.updatePassword);

// Update user limits (admin only)
router.put('/:id/limits', authenticate, isAdmin, userController.updateUserLimits);

// Delete user (admin only)
router.delete('/:id', authenticate, isAdmin, userController.deleteUser);

module.exports = router;
