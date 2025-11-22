const axios = require('axios');
const { createLogger } = require('../../utils/logger');
const logger = createLogger('huggingface-service');

// Test connection to HuggingFace
const testConnection = async (provider) => {
  try {
    const response = await axios.get('https://api-inference.huggingface.co/models', {
      headers: {
        'Authorization': `Bearer ${provider.apiKey}`
      }
    });
    
    if (response.status === 200) {
      // Extract code-related models
      const availableModels = response.data
        .filter(model => 
          model.pipeline_tag === 'text-generation' || 
          model.pipeline_tag === 'text2text-generation'
        )
        .map(model => ({
          id: model.id,
          name: model.id,
          maxTokens: 2048,
          costPerToken: 0.000001
        }));
      
      return {
        success: true,
        models: availableModels.slice(0, 20) // Limit to 20 models for simplicity
      };
    }
    
    return {
      success: false,
      error: 'Failed to retrieve models'
    };
  } catch (error) {
    logger.error('HuggingFace connection test error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to connect to HuggingFace API');
  }
};

// Generate response from HuggingFace
const generateResponse = async (provider, model, messages) => {
  try {
    // Convert messages to a simple text prompt
    const prompt = messages.map(msg => {
      if (msg.role === 'system') {
        return `# System\n${msg.content}`;
      } else if (msg.role === 'user') {
        return `# User\n${msg.content}`;
      } else if (msg.role === 'assistant') {
        return `# Assistant\n${msg.content}`;
      }
      return msg.content;
    }).join('\n\n');
    
    // Add final prompt for the assistant to respond
    const finalPrompt = `${prompt}\n\n# Assistant\n`;
    
    const response = await axios.post(
      `https://api-inference.huggingface.co/models/${model}`,
      {
        inputs: finalPrompt,
        parameters: {
          max_new_tokens: 2048,
          temperature: 0.7,
          return_full_text: false
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${provider.apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (response.status === 200) {
      let content = '';
      
      // HuggingFace may return different response formats
      if (Array.isArray(response.data)) {
        content = response.data[0].generated_text;
      } else if (response.data.generated_text) {
        content = response.data.generated_text;
      } else {
        content = JSON.stringify(response.data);
      }
      
      // Estimate token usage
      const inputChars = finalPrompt.length;
      const outputChars = content.length;
      const estimatedTokens = Math.ceil((inputChars + outputChars) / 4);
      
      return {
        content: content,
        tokensUsed: estimatedTokens
      };
    }
    
    throw new Error('Failed to generate response');
  } catch (error) {
    logger.error('HuggingFace generate response error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to generate response from HuggingFace');
  }
};

module.exports = {
  testConnection,
  generateResponse
};
