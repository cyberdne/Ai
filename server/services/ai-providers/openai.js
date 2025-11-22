const axios = require('axios');
const { createLogger } = require('../../utils/logger');
const logger = createLogger('openai-service');

// Test connection to OpenAI
const testConnection = async (provider) => {
  try {
    const response = await axios.get('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${provider.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.status === 200) {
      // Extract available models
      const availableModels = response.data.data
        .filter(model => 
          model.id.includes('gpt') || 
          model.id.includes('codex') || 
          model.id.includes('code')
        )
        .map(model => ({
          id: model.id,
          name: model.id,
          maxTokens: model.id.includes('gpt-4') ? 8192 : 4096,
          costPerToken: model.id.includes('gpt-4') ? 0.00003 : 0.000002
        }));
      
      return {
        success: true,
        models: availableModels
      };
    }
    
    return {
      success: false,
      error: 'Failed to retrieve models'
    };
  } catch (error) {
    logger.error('OpenAI connection test error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to connect to OpenAI API');
  }
};

// Generate response from OpenAI
const generateResponse = async (provider, model, messages) => {
  try {
    const baseUrl = provider.baseUrl || 'https://api.openai.com/v1';
    
    const response = await axios.post(
      `${baseUrl}/chat/completions`,
      {
        model: model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        temperature: 0.7,
        max_tokens: 2048
      },
      {
        headers: {
          'Authorization': `Bearer ${provider.apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (response.status === 200) {
      return {
        content: response.data.choices[0].message.content,
        tokensUsed: response.data.usage.total_tokens
      };
    }
    
    throw new Error('Failed to generate response');
  } catch (error) {
    logger.error('OpenAI generate response error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to generate response from OpenAI');
  }
};

module.exports = {
  testConnection,
  generateResponse
};
