const express = require('express');
const router = express.Router();
const aiProviderController = require('../controllers/aiProviderController');
const { authenticate } = require('../middleware/auth');

// Get all AI providers
router.get('/', authenticate, aiProviderController.getAllProviders);

// Get provider by ID
router.get('/:id', authenticate, aiProviderController.getProviderById);

// Create provider
router.post('/', authenticate, aiProviderController.createProvider);

// Update provider
router.put('/:id', authenticate, aiProviderController.updateProvider);

// Delete provider
router.delete('/:id', authenticate, aiProviderController.deleteProvider);

// Test provider connection
router.post('/:id/test', authenticate, aiProviderController.testProvider);

module.exports = router;
