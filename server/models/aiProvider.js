const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AiProviderSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: ['openai', 'anthropic', 'google', 'huggingface', 'custom'],
    default: 'openai'
  },
  apiKey: {
    type: String,
    required: true
  },
  baseUrl: {
    type: String,
    default: null
  },
  models: [{
    id: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    maxTokens: {
      type: Number,
      default: 4096
    },
    costPerToken: {
      type: Number,
      default: 0.0001
    }
  }],
  active: {
    type: Boolean,
    default: true
  },
  owner: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('AiProvider', AiProviderSchema);
