const axios = require('axios');
const { createLogger } = require('../../utils/logger');
const logger = createLogger('anthropic-service');

// Test connection to Anthropic
const testConnection = async (provider) => {
  try {
    // Anthropic doesn't have a models endpoint, so we'll make a simple request
    // to check if the API key is valid
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-2',
        messages: [{ role: 'user', content: 'Hello, are you working?' }],
        max_tokens: 10
      },
      {
        headers: {
          'x-api-key': provider.apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (response.status === 200) {
      // Define available models
      const availableModels = [
        {
          id: 'claude-2',
          name: 'Claude 2',
          maxTokens: 100000,
          costPerToken: 0.00001
        },
        {
          id: 'claude-instant-1',
          name: 'Claude Instant',
          maxTokens: 100000,
          costPerToken: 0.000002
        }
      ];
      
      return {
        success: true,
        models: availableModels
      };
    }
    
    return {
      success: false,
      error: 'Failed to connect to Anthropic API'
    };
  } catch (error) {
    logger.error('Anthropic connection test error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to connect to Anthropic API');
  }
};

// Generate response from Anthropic
const generateResponse = async (provider, model, messages) => {
  try {
    // Convert messages from our format to Anthropic's format
    // Anthropic only accepts alternating user/assistant messages
    // We'll convert the system message to a user message if needed
    let anthropicMessages = [];
    
    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];
      
      if (message.role === 'system') {
        // Add system message as a user message
        anthropicMessages.push({
          role: 'user',
          content: `System: ${message.content}\n\nUser: Please acknowledge.`
        });
        
        // Add a placeholder assistant response
        anthropicMessages.push({
          role: 'assistant',
          content: 'I understand and will follow these instructions.'
        });
      } else {
        anthropicMessages.push({
          role: message.role,
          content: message.content
        });
      }
    }
    
    // Make sure the last message is from the user
    if (anthropicMessages.length === 0 || anthropicMessages[anthropicMessages.length - 1].role === 'assistant') {
      throw new Error('The last message must be from the user');
    }
    
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: model,
        messages: anthropicMessages,
        max_tokens: 2048
      },
      {
        headers: {
          'x-api-key': provider.apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (response.status === 200) {
      // Estimate token usage since Anthropic doesn't return it directly
      // Approximation: 4 chars ≈ 1 token
      const inputText = anthropicMessages.map(m => m.content).join(' ');
      const outputText = response.data.content;
      const totalChars = inputText.length + outputText.length;
      const estimatedTokens = Math.ceil(totalChars / 4);
      
      return {
        content: response.data.content,
        tokensUsed: estimatedTokens
      };
    }
    
    throw new Error('Failed to generate response');
  } catch (error) {
    logger.error('Anthropic generate response error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to generate response from Anthropic');
  }
};

module.exports = {
  testConnection,
  generateResponse
};
