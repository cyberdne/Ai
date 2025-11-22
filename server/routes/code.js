const express = require('express');
const router = express.Router();
const codeController = require('../controllers/codeController');
const { authenticate, checkUsageLimits } = require('../middleware/auth');

// Create a new code session
router.post('/session', authenticate, codeController.createSession);

// Get all sessions for the current user
router.get('/session', authenticate, codeController.getUserSessions);

// Get session by ID
router.get('/session/:id', authenticate, codeController.getSessionById);

// Send message in a session
router.post('/session/:id/message', authenticate, checkUsageLimits, codeController.sendMessage);

// Update a session
router.put('/session/:id', authenticate, codeController.updateSession);

// Delete a session
router.delete('/session/:id', authenticate, codeController.deleteSession);

module.exports = router;
