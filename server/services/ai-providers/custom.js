const axios = require('axios');
const { createLogger } = require('../../utils/logger');
const logger = createLogger('custom-service');

// Test connection to a custom AI provider
const testConnection = async (provider) => {
  try {
    if (!provider.baseUrl) {
      throw new Error('Base URL is required for custom AI providers');
    }
    
    // Try to make a simple request to check if the API is accessible
    const response = await axios.get(provider.baseUrl, {
      headers: {
        'Authorization': `Bearer ${provider.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.status >= 200 && response.status < 300) {
      return {
        success: true,
        models: provider.models || []
      };
    }
    
    return {
      success: false,
      error: 'Failed to connect to custom AI provider'
    };
  } catch (error) {
    logger.error('Custom AI provider connection test error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to connect to custom AI provider');
  }
};

// Generate response from a custom AI provider
const generateResponse = async (provider, model, messages) => {
  try {
    if (!provider.baseUrl) {
      throw new Error('Base URL is required for custom AI providers');
    }
    
    // Create a request based on the custom provider's expected format
    // This is a generic implementation; specific providers might need adjustments
    const response = await axios.post(
      `${provider.baseUrl}/generate`,
      {
        model: model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        max_tokens: 2048,
        temperature: 0.7
      },
      {
        headers: {
          'Authorization': `Bearer ${provider.apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (response.status >= 200 && response.status < 300) {
      let content = '';
      let tokensUsed = 0;
      
      // Try to parse the response based on common API formats
      if (response.data.choices && response.data.choices[0]) {
        content = response.data.choices[0].message?.content || response.data.choices[0].text;
      } else if (response.data.message) {
        content = response.data.message;
      } else if (response.data.output) {
        content = response.data.output;
      } else if (response.data.result) {
        content = response.data.result;
      } else {
        content = JSON.stringify(response.data);
      }
      
      // Try to extract token usage information if available
      if (response.data.usage && response.data.usage.total_tokens) {
        tokensUsed = response.data.usage.total_tokens;
      } else {
        // Estimate token usage
        const inputText = messages.map(m => m.content).join(' ');
        const totalChars = inputText.length + content.length;
        tokensUsed = Math.ceil(totalChars / 4);
      }
      
      return {
        content,
        tokensUsed
      };
    }
    
    throw new Error('Failed to generate response from custom AI provider');
  } catch (error) {
    logger.error('Custom AI generate response error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to generate response from custom AI provider');
  }
};

module.exports = {
  testConnection,
  generateResponse
};
