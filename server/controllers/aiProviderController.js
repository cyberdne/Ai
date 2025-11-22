const AiProvider = require('../models/aiProvider');
const { AppError } = require('../utils/errorHandler');
const { createLogger } = require('../utils/logger');
const logger = createLogger('ai-provider-controller');

// Get all AI providers
const getAllProviders = async (req, res, next) => {
  try {
    // If user is admin, show all providers
    // If user is regular user, show only their providers
    const query = req.user.role === 'admin' ? {} : { owner: req.user._id };
    
    const providers = await AiProvider.find(query)
      .populate('owner', 'username email')
      .select('-apiKey'); // Don't send API keys
    
    res.status(200).json({
      success: true,
      count: providers.length,
      data: providers
    });
  } catch (error) {
    logger.error('Get all providers error:', error);
    next(new AppError('Failed to retrieve AI providers', 500));
  }
};

// Get provider by ID
const getProviderById = async (req, res, next) => {
  try {
    const provider = await AiProvider.findById(req.params.id)
      .populate('owner', 'username email');
    
    if (!provider) {
      return next(new AppError('AI provider not found', 404));
    }
    
    // Check if user is allowed to access this provider
    if (req.user.role !== 'admin' && provider.owner._id.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to access this AI provider', 403));
    }
    
    // Don't send API key unless it's the owner or an admin
    const providerObj = provider.toObject();
    if (req.user.role !== 'admin' && provider.owner._id.toString() !== req.user._id.toString()) {
      delete providerObj.apiKey;
    }
    
    res.status(200).json({
      success: true,
      data: providerObj
    });
  } catch (error) {
    logger.error('Get provider by ID error:', error);
    next(new AppError('Failed to retrieve AI provider', 500));
  }
};

// Create AI provider
const createProvider = async (req, res, next) => {
  try {
    const { name, type, apiKey, baseUrl, models } = req.body;
    
    // Create new provider
    const newProvider = new AiProvider({
      name,
      type,
      apiKey,
      baseUrl: baseUrl || null,
      models: models || [],
      owner: req.user._id
    });
    
    await newProvider.save();
    
    res.status(201).json({
      success: true,
      message: 'AI provider created successfully',
      data: newProvider
    });
  } catch (error) {
    logger.error('Create provider error:', error);
    next(new AppError('Failed to create AI provider', 500));
  }
};

// Update AI provider
const updateProvider = async (req, res, next) => {
  try {
    const { name, type, apiKey, baseUrl, models, active } = req.body;
    
    // Find provider
    const provider = await AiProvider.findById(req.params.id);
    
    if (!provider) {
      return next(new AppError('AI provider not found', 404));
    }
    
    // Check if user is authorized to update
    if (req.user.role !== 'admin' && provider.owner.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to update this AI provider', 403));
    }
    
    // Update fields
    provider.name = name || provider.name;
    provider.type = type || provider.type;
    provider.apiKey = apiKey || provider.apiKey;
    provider.baseUrl = baseUrl || provider.baseUrl;
    provider.models = models || provider.models;
    provider.active = active !== undefined ? active : provider.active;
    
    await provider.save();
    
    res.status(200).json({
      success: true,
      message: 'AI provider updated successfully',
      data: provider
    });
  } catch (error) {
    logger.error('Update provider error:', error);
    next(new AppError('Failed to update AI provider', 500));
  }
};

// Delete AI provider
const deleteProvider = async (req, res, next) => {
  try {
    // Find provider
    const provider = await AiProvider.findById(req.params.id);
    
    if (!provider) {
      return next(new AppError('AI provider not found', 404));
    }
    
    // Check if user is authorized to delete
    if (req.user.role !== 'admin' && provider.owner.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to delete this AI provider', 403));
    }
    
    await AiProvider.findByIdAndDelete(req.params.id);
    
    res.status(200).json({
      success: true,
      message: 'AI provider deleted successfully'
    });
  } catch (error) {
    logger.error('Delete provider error:', error);
    next(new AppError('Failed to delete AI provider', 500));
  }
};

// Test AI provider connection
const testProvider = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Find provider
    const provider = await AiProvider.findById(id);
    
    if (!provider) {
      return next(new AppError('AI provider not found', 404));
    }
    
    // Check if user is authorized
    if (req.user.role !== 'admin' && provider.owner.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to test this AI provider', 403));
    }
    
    // Get the appropriate service based on provider type
    const aiService = require(`../services/ai-providers/${provider.type}`);
    
    // Test connection
    const testResult = await aiService.testConnection(provider);
    
    res.status(200).json({
      success: true,
      message: 'Connection test successful',
      data: testResult
    });
  } catch (error) {
    logger.error('Test provider error:', error);
    next(new AppError(`Connection test failed: ${error.message}`, 500));
  }
};

module.exports = {
  getAllProviders,
  getProviderById,
  createProvider,
  updateProvider,
  deleteProvider,
  testProvider
};
