const axios = require('axios');
const { createLogger } = require('../../utils/logger');
const logger = createLogger('google-service');

// Test connection to Google AI
const testConnection = async (provider) => {
  try {
    // Google Vertex AI requires a project ID in the API key or config
    // For simplicity, we'll assume the API key format is PROJECT_ID:API_KEY
    const [projectId, apiKey] = provider.apiKey.split(':');
    
    if (!projectId || !apiKey) {
      throw new Error('Invalid API key format. Expected format: PROJECT_ID:API_KEY');
    }
    
    const response = await axios.get(
      `https://us-central1-aiplatform.googleapis.com/v1/projects/${projectId}/locations/us-central1/publishers/google/models`,
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (response.status === 200) {
      // Extract available models
      const availableModels = response.data.models
        .filter(model => 
          model.displayName.includes('PaLM') || 
          model.displayName.includes('Gemini')
        )
        .map(model => ({
          id: model.name,
          name: model.displayName,
          maxTokens: 8192,
          costPerToken: 0.00001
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
    logger.error('Google AI connection test error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to connect to Google AI API');
  }
};

// Generate response from Google AI
const generateResponse = async (provider, model, messages) => {
  try {
    // Extract project ID and API key
    const [projectId, apiKey] = provider.apiKey.split(':');
    
    if (!projectId || !apiKey) {
      throw new Error('Invalid API key format. Expected format: PROJECT_ID:API_KEY');
    }
    
    // Convert messages to Google's format
    const prompt = messages.map(msg => {
      if (msg.role === 'system') {
        return `System: ${msg.content}`;
      } else if (msg.role === 'user') {
        return `Human: ${msg.content}`;
      } else if (msg.role === 'assistant') {
        return `AI: ${msg.content}`;
      }
      return msg.content;
    }).join('\n\n');
    
    const response = await axios.post(
      `https://us-central1-aiplatform.googleapis.com/v1/projects/${projectId}/locations/us-central1/publishers/google/models/${model}:predict`,
      {
        instances: [
          {
            prompt: prompt + '\n\nAI:',
            max_output_tokens: 2048,
            temperature: 0.7
          }
        ]
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (response.status === 200) {
      const content = response.data.predictions[0].content;
      
      // Estimate token usage (Google doesn't provide this)
      // Approximation: 4 chars ≈ 1 token
      const inputChars = prompt.length;
      const outputChars = content.length;
      const estimatedTokens = Math.ceil((inputChars + outputChars) / 4);
      
      return {
        content: content,
        tokensUsed: estimatedTokens
      };
    }
    
    throw new Error('Failed to generate response');
  } catch (error) {
    logger.error('Google AI generate response error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to generate response from Google AI');
  }
};

module.exports = {
  testConnection,
  generateResponse
};
