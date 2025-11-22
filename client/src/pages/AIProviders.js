import React, { useState, useEffect } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw } from 'react-icons/fi';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const AIProviders = () => {
  const { user } = useAuth();
  const [providers, setProviders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentProvider, setCurrentProvider] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'openai',
    apiKey: '',
    baseUrl: '',
    models: []
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  
  useEffect(() => {
    fetchProviders();
  }, []);
  
  const fetchProviders = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get('/api/ai-providers');
      setProviders(res.data.data);
    } catch (error) {
      console.error('Error fetching AI providers:', error);
      toast.error('Failed to load AI providers');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };
  
  const handleAddProvider = async (e) => {
    e.preventDefault();
    
    try {
      setIsSubmitting(true);
      
      // Validate form
      if (!formData.name || !formData.type || !formData.apiKey) {
        toast.error('Please fill in all required fields');
        setIsSubmitting(false);
        return;
      }
      
      const res = await axios.post('/api/ai-providers', formData);
      
      if (res.data.success) {
        toast.success('AI provider added successfully');
        fetchProviders();
        setShowAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error('Error adding AI provider:', error);
      toast.error(error.response?.data?.message || 'Failed to add AI provider');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleUpdateProvider = async (e) => {
    e.preventDefault();
    
    try {
      setIsSubmitting(true);
      
      // Validate form
      if (!formData.name || !formData.type || !formData.apiKey) {
        toast.error('Please fill in all required fields');
        setIsSubmitting(false);
        return;
      }
      
      const res = await axios.put(`/api/ai-providers/${currentProvider._id}`, formData);
      
      if (res.data.success) {
        toast.success('AI provider updated successfully');
        fetchProviders();
        setShowEditModal(false);
        resetForm();
      }
    } catch (error) {
      console.error('Error updating AI provider:', error);
      toast.error(error.response?.data?.message || 'Failed to update AI provider');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleDeleteProvider = async (id) => {
    if (window.confirm('Are you sure you want to delete this AI provider?')) {
      try {
        const res = await axios.delete(`/api/ai-providers/${id}`);
        
        if (res.data.success) {
          toast.success('AI provider deleted successfully');
          fetchProviders();
        }
      } catch (error) {
        console.error('Error deleting AI provider:', error);
        toast.error(error.response?.data?.message || 'Failed to delete AI provider');
      }
    }
  };
  
  const handleTestConnection = async (id) => {
    try {
      setIsTesting(true);
      
      const res = await axios.post(`/api/ai-providers/${id}/test`);
      
      if (res.data.success) {
        toast.success('Connection test successful');
        
        // If the provider is being edited/added, update its models
        if (currentProvider && currentProvider._id === id) {
          setFormData({
            ...formData,
            models: res.data.data.models
          });
        }
        
        // Update providers list with new models
        setProviders(providers.map(p => 
          p._id === id ? { ...p, models: res.data.data.models } : p
        ));
      }
    } catch (error) {
      console.error('Error testing AI provider connection:', error);
      toast.error(error.response?.data?.message || 'Connection test failed');
    } finally {
      setIsTesting(false);
    }
  };
  
  const openEditModal = (provider) => {
    setCurrentProvider(provider);
    setFormData({
      name: provider.name,
      type: provider.type,
      apiKey: provider.apiKey,
      baseUrl: provider.baseUrl || '',
      models: provider.models || []
    });
    setShowEditModal(true);
  };
  
  const resetForm = () => {
    setFormData({
      name: '',
      type: 'openai',
      apiKey: '',
      baseUrl: '',
      models: []
    });
    setCurrentProvider(null);
  };
  
  const providerTypeOptions = [
    { value: 'openai', label: 'OpenAI' },
    { value: 'anthropic', label: 'Anthropic' },
    { value: 'google', label: 'Google AI' },
    { value: 'huggingface', label: 'HuggingFace' },
    { value: 'custom', label: 'Custom Provider' }
  ];
  
  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">AI Providers</h1>
        <button
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          <FiPlus className="mr-2" />
          Add Provider
        </button>
      </div>
      
      {isLoading ? (
        <div className="text-center py-10">
          <div className="animate-spin mx-auto h-8 w-8 border-t-2 border-b-2 border-blue-600 rounded-full"></div>
          <p className="mt-4 text-gray-600">Loading providers...</p>
        </div>
      ) : providers.length > 0 ? (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Models
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {providers.map((provider) => (
                <tr key={provider._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{provider.name}</div>
                    {provider.baseUrl && (
                      <div className="text-xs text-gray-500 truncate max-w-xs" title={provider.baseUrl}>
                        {provider.baseUrl}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      {providerTypeOptions.find(opt => opt.value === provider.type)?.label || provider.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {provider.models && provider.models.length > 0
                        ? provider.models.length === 1
                          ? provider.models[0].name
                          : `${provider.models.length} models`
                        : 'No models'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      provider.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {provider.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleTestConnection(provider._id)}
                      className="text-indigo-600 hover:text-indigo-900 mr-3"
                      title="Test Connection"
                    >
                      <FiRefreshCw />
                    </button>
                    <button
                      onClick={() => openEditModal(provider)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                      title="Edit Provider"
                    >
                      <FiEdit2 />
                    </button>
                    <button
                      onClick={() => handleDeleteProvider(provider._id)}
                      className="text-red-600 hover:text-red-900"
                      title="Delete Provider"
                    >
                      <FiTrash2 />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-10 bg-white shadow rounded-lg">
          <p className="text-gray-500 mb-4">No AI providers configured yet</p>
          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            <FiPlus className="mr-2" />
            Add your first AI provider
          </button>
        </div>
      )}
      
      {/* Add Provider Modal */}
      {showAddModal && (
        <div className="fixed inset-0 overflow-y-auto z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black opacity-50"></div>
          <div className="relative bg-white rounded-lg max-w-md w-full p-6 mx-4">
            <h2 className="text-xl font-semibold mb-4">Add AI Provider</h2>
            
            <form onSubmit={handleAddProvider}>
              <div className="mb-4">
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Provider Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                  Provider Type *
                </label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                >
                  {providerTypeOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="mb-4">
                <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-1">
                  API Key *
                </label>
                <input
                  type="password"
                  id="apiKey"
                  name="apiKey"
                  value={formData.apiKey}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                />
                {formData.type === 'google' && (
                  <p className="text-xs text-gray-500 mt-1">
                    For Google AI, use format: PROJECT_ID:API_KEY
                  </p>
                )}
              </div>
              
              {(formData.type === 'custom' || formData.type === 'openai') && (
                <div className="mb-4">
                  <label htmlFor="baseUrl" className="block text-sm font-medium text-gray-700 mb-1">
                    Base URL {formData.type === 'custom' && '*'}
                  </label>
                  <input
                    type="text"
                    id="baseUrl"
                    name="baseUrl"
                    value={formData.baseUrl}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                    required={formData.type === 'custom'}
                    placeholder={formData.type === 'openai' ? 'https://api.openai.com/v1' : ''}
                  />
                  {formData.type === 'openai' && (
                    <p className="text-xs text-gray-500 mt-1">
                      Leave empty for default OpenAI API URL
                    </p>
                  )}
                </div>
              )}
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleTestConnection(currentProvider?._id)}
                  className="px-4 py-2 border border-blue-300 rounded-md text-blue-700 hover:bg-blue-50 flex items-center"
                  disabled={isTesting || !formData.apiKey}
                >
                  {isTesting && (
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  )}
                  Test Connection
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 rounded-md text-white hover:bg-blue-700 flex items-center"
                  disabled={isSubmitting}
                >
                  {isSubmitting && (
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  )}
                  Add Provider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Edit Provider Modal */}
      {showEditModal && (
        <div className="fixed inset-0 overflow-y-auto z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black opacity-50"></div>
          <div className="relative bg-white rounded-lg max-w-md w-full p-6 mx-4">
            <h2 className="text-xl font-semibold mb-4">Edit AI Provider</h2>
            
            <form onSubmit={handleUpdateProvider}>
              <div className="mb-4">
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Provider Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                  Provider Type *
                </label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                >
                  {providerTypeOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="mb-4">
                <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-1">
                  API Key *
                </label>
                <input
                  type="password"
                  id="apiKey"
                  name="apiKey"
                  value={formData.apiKey}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                />
              </div>
              
              {(formData.type === 'custom' || formData.type === 'openai') && (
                <div className="mb-4">
                  <label htmlFor="baseUrl" className="block text-sm font-medium text-gray-700 mb-1">
                    Base URL {formData.type === 'custom' && '*'}
                  </label>
                  <input
                    type="text"
                    id="baseUrl"
                    name="baseUrl"
                    value={formData.baseUrl}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                    required={formData.type === 'custom'}
                    placeholder={formData.type === 'openai' ? 'https://api.openai.com/v1' : ''}
                  />
                </div>
              )}
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Models
                </label>
                <div className="p-3 bg-gray-50 rounded-md max-h-40 overflow-y-auto">
                  {formData.models && formData.models.length > 0 ? (
                    <ul className="text-sm">
                      {formData.models.map((model, index) => (
                        <li key={index} className="mb-1 flex justify-between">
                          <span>{model.name}</span>
                          <span className="text-gray-500 text-xs">ID: {model.id}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No models available. Click "Test Connection" to fetch models.
                    </p>
                  )}
                </div>
              </div>
              
              <div className="mb-4">
                <label htmlFor="active" className="flex items-center">
                  <input
                    type="checkbox"
                    id="active"
                    name="active"
                    checked={formData.active !== false}
                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700">Active</span>
                </label>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleTestConnection(currentProvider._id)}
                  className="px-4 py-2 border border-blue-300 rounded-md text-blue-700 hover:bg-blue-50 flex items-center"
                  disabled={isTesting}
                >
                  {isTesting && (
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  )}
                  Test Connection
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 rounded-md text-white hover:bg-blue-700 flex items-center"
                  disabled={isSubmitting}
                >
                  {isSubmitting && (
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  )}
                  Update Provider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIProviders;
