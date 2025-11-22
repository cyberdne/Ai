const CodeSession = require('../models/codeSession');
const AiProvider = require('../models/aiProvider');
const User = require('../models/user');
const { AppError } = require('../utils/errorHandler');
const { createLogger } = require('../utils/logger');
const logger = createLogger('code-controller');

// Create a new code session
const createSession = async (req, res, next) => {
  try {
    const { title, description, language, aiProviderId, model } = req.body;
    
    // Check if AI provider exists
    const provider = await AiProvider.findById(aiProviderId);
    
    if (!provider) {
      return next(new AppError('AI provider not found', 404));
    }
    
    // Check if model is valid for this provider
    const isValidModel = provider.models.some(m => m.id === model);
    
    if (!isValidModel) {
      return next(new AppError('Invalid model for this AI provider', 400));
    }
    
    // Create new session
    const newSession = new CodeSession({
      title,
      description: description || '',
      user: req.user._id,
      language: language || 'javascript',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful AI coding assistant. Help the user write, debug, and improve their code.'
        }
      ],
      aiProvider: aiProviderId,
      model,
      tokensUsed: 0
    });
    
    await newSession.save();
    
    res.status(201).json({
      success: true,
      message: 'Code session created successfully',
      data: newSession
    });
  } catch (error) {
    logger.error('Create session error:', error);
    next(new AppError('Failed to create code session', 500));
  }
};

// Get all sessions for the current user
const getUserSessions = async (req, res, next) => {
  try {
    const sessions = await CodeSession.find({ user: req.user._id })
      .sort({ updatedAt: -1 })
      .populate('aiProvider', 'name type');
    
    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions
    });
  } catch (error) {
    logger.error('Get user sessions error:', error);
    next(new AppError('Failed to retrieve code sessions', 500));
  }
};

// Get session by ID
const getSessionById = async (req, res, next) => {
  try {
    const session = await CodeSession.findById(req.params.id)
      .populate('aiProvider', 'name type models')
      .populate('user', 'username');
    
    if (!session) {
      return next(new AppError('Code session not found', 404));
    }
    
    // Check if user is authorized to access this session
    if (req.user.role !== 'admin' && session.user._id.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to access this code session', 403));
    }
    
    res.status(200).json({
      success: true,
      data: session
    });
  } catch (error) {
    logger.error('Get session by ID error:', error);
    next(new AppError('Failed to retrieve code session', 500));
  }
};

// Send message to AI in a session
const sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    const sessionId = req.params.id;
    
    // Find session
    const session = await CodeSession.findById(sessionId)
      .populate('aiProvider');
    
    if (!session) {
      return next(new AppError('Code session not found', 404));
    }
    
    // Check if user is authorized
    if (session.user.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to send messages in this session', 403));
    }
    
    // Check if AI provider is active
    if (!session.aiProvider.active) {
      return next(new AppError('AI provider is inactive', 400));
    }
    
    // Add user message to session
    session.messages.push({
      role: 'user',
      content: message,
      timestamp: Date.now()
    });
    
    await session.save();
    
    // Get the appropriate service based on provider type
    const aiService = require(`../services/ai-providers/${session.aiProvider.type}`);
    
    // Send message to AI
    const aiResponse = await aiService.generateResponse(
      session.aiProvider,
      session.model,
      session.messages
    );
    
    // Add AI response to session
    session.messages.push({
      role: 'assistant',
      content: aiResponse.content,
      timestamp: Date.now()
    });
    
    // Update tokens used
    session.tokensUsed += aiResponse.tokensUsed || 0;
    
    await session.save();
    
    // Update user's token usage if not unlimited
    if (!req.user.usageLimits.isUnlimited) {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { 'usageLimits.tokensLeft': -(aiResponse.tokensUsed || 0) }
      });
    }
    
    res.status(200).json({
      success: true,
      data: {
        message: aiResponse.content,
        tokensUsed: aiResponse.tokensUsed || 0
      }
    });
  } catch (error) {
    logger.error('Send message error:', error);
    next(new AppError(`Failed to send message: ${error.message}`, 500));
  }
};

// Delete a session
const deleteSession = async (req, res, next) => {
  try {
    const session = await CodeSession.findById(req.params.id);
    
    if (!session) {
      return next(new AppError('Code session not found', 404));
    }
    
    // Check if user is authorized
    if (req.user.role !== 'admin' && session.user.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to delete this session', 403));
    }
    
    await CodeSession.findByIdAndDelete(req.params.id);
    
    res.status(200).json({
      success: true,
      message: 'Code session deleted successfully'
    });
  } catch (error) {
    logger.error('Delete session error:', error);
    next(new AppError('Failed to delete code session', 500));
  }
};

// Update a session
const updateSession = async (req, res, next) => {
  try {
    const { title, description, language } = req.body;
    
    const session = await CodeSession.findById(req.params.id);
    
    if (!session) {
      return next(new AppError('Code session not found', 404));
    }
    
    // Check if user is authorized
    if (session.user.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to update this session', 403));
    }
    
    // Update fields
    session.title = title || session.title;
    session.description = description !== undefined ? description : session.description;
    session.language = language || session.language;
    
    await session.save();
    
    res.status(200).json({
      success: true,
      message: 'Code session updated successfully',
      data: session
    });
  } catch (error) {
    logger.error('Update session error:', error);
    next(new AppError('Failed to update code session', 500));
  }
};

module.exports = {
  createSession,
  getUserSessions,
  getSessionById,
  sendMessage,
  deleteSession,
  updateSession
};
