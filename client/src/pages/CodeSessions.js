import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import axios from 'axios';
import toast from 'react-hot-toast';

const CodeSessions = () => {
  const [sessions, setSessions] = useState([]);
  const [providers, setProviders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    language: 'javascript',
    aiProviderId: '',
    model: ''
  });
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  
  useEffect(() => {
    fetchData();
  }, []);
  
  const fetchData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch sessions
      const sessionsRes = await axios.get('/api/code/session');
      setSessions(sessionsRes.data.data);
      
      // Fetch providers
      const providersRes = await axios.get('/api/ai-providers');
      setProviders(providersRes.data.data);
      
      if (providersRes.data.data.length > 0) {
        // Set the first provider as the default
        const defaultProvider = providersRes.data.data[0];
        setSelectedProvider(defaultProvider);
        setFormData({
          ...formData,
          aiProviderId: defaultProvider._id,
          model: defaultProvider.models && defaultProvider.models.length > 0
            ? defaultProvider.models[0].id
            : ''
        });
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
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
    
    // If provider changed, update the model options
    if (name === 'aiProviderId') {
      const provider = providers.find(p => p._id === value);
      setSelectedProvider(provider);
      
      if (provider && provider.models && provider.models.length > 0) {
        setFormData({
          ...formData,
          aiProviderId: value,
          model: provider.models[0].id
        });
      } else {
        setFormData({
          ...formData,
          aiProviderId: value,
          model: ''
        });
      }
    }
  };
  
  const handleCreateSession = async (e) => {
    e.preventDefault();
    
    try {
      setIsSubmitting(true);
      
      // Validate form
      if (!formData.title || !formData.aiProviderId || !formData.model) {
        toast.error('Please fill in all required fields');
        setIsSubmitting(false);
        return;
      }
      
      const res = await axios.post('/api/code/session', formData);
      
      if (res.data.success) {
        toast.success('Code session created successfully');
        setShowCreateModal(false);
        navigate(`/code-sessions/${res.data.data._id}`);
      }
    } catch (error) {
      console.error('Error creating code session:', error);
      toast.error(error.response?.data?.message || 'Failed to create code session');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleDeleteSession = async (id) => {
    if (window.confirm('Are you sure you want to delete this code session?')) {
      try {
        const res = await axios.delete(`/api/code/session/${id}`);
        
        if (res.data.success) {
          toast.success('Code session deleted successfully');
          setSessions(sessions.filter(session => session._id !== id));
        }
      } catch (error) {
        console.error('Error deleting code session:', error);
        toast.error(error.response?.data?.message || 'Failed to delete code session');
      }
    }
  };
  
  const languageOptions = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'csharp', label: 'C#' },
    { value: 'cpp', label: 'C++' },
    { value: 'php', label: 'PHP' },
    { value: 'ruby', label: 'Ruby' },
    { value: 'go', label: 'Go' },
    { value: 'swift', label: 'Swift' },
    { value: 'kotlin', label: 'Kotlin' },
    { value: 'rust', label: 'Rust' }
  ];
  
  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Code Sessions</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          disabled={providers.length === 0}
        >
          <FiPlus className="mr-2" />
          New Session
        </button>
      </div>
      
      {isLoading ? (
        <div className="text-center py-10">
          <div className="animate-spin mx-auto h-8 w-8 border-t-2 border-b-2 border-blue-600 rounded-full"></div>
          <p className="mt-4 text-gray-600">Loading sessions...</p>
        </div>
      ) : sessions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sessions.map((session) => (
            <div key={session._id} className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex justify-between items-start">
                  <h2 className="text-lg font-semibold">{session.title}</h2>
                  <div className="flex">
                    <button
                      onClick={() => handleDeleteSession(session._id)}
                      className="text-red-600 hover:text-red-900 ml-2"
                      title="Delete Session"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
                <p className="text-gray-600 text-sm mt-2 h-12 overflow-hidden">
                  {session.description || 'No description'}
                </p>
                <div className="mt-4 flex justify-between items-center">
                  <div>
                    <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                      {languageOptions.find(lang => lang.value === session.language)?.label || session.language}
                    </span>
                    <span className="ml-2 text-xs text-gray-500">
                      {new Date(session.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <Link
                    to={`/code-sessions/${session._id}`}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    Continue
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-10 bg-white shadow rounded-lg">
          {providers.length === 0 ? (
            <>
              <p className="text-gray-500 mb-4">You need to set up an AI provider first</p>
              <Link
                to="/ai-providers"
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <FiPlus className="mr-2" />
                Add AI Provider
              </Link>
            </>
          ) : (
            <>
              <p className="text-gray-500 mb-4">No code sessions yet</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <FiPlus className="mr-2" />
                Create your first session
              </button>
            </>
          )}
        </div>
      )}
      
      {/* Create Session Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 overflow-y-auto z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black opacity-50"></div>
          <div className="relative bg-white rounded-lg max-w-md w-full p-6 mx-4">
            <h2 className="text-xl font-semibold mb-4">Create New Code Session</h2>
            
            <form onSubmit={handleCreateSession}>
              <div className="mb-4">
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                  Session Title *
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                ></textarea>
              </div>
              
              <div className="mb-4">
                <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-1">
                  Programming Language
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                >
                  {languageOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="mb-4">
                <label htmlFor="aiProviderId" className="block text-sm font-medium text-gray-700 mb-1">
                  AI Provider *
                </label>
                <select
                  id="aiProviderId"
                  name="aiProviderId"
                  value={formData.aiProviderId}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                >
                  <option value="">Select AI Provider</option>
                  {providers.map(provider => (
                    <option key={provider._id} value={provider._id}>
                      {provider.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="mb-4">
                <label htmlFor="model" className="block text-sm font-medium text-gray-700 mb-1">
                  AI Model *
                </label>
                <select
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                  required
                  disabled={!selectedProvider || !selectedProvider.models || selectedProvider.models.length === 0}
                >
                  <option value="">Select Model</option>
                  {selectedProvider && selectedProvider.models && selectedProvider.models.map(model => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                    </option>
                  ))}
                </select>
                {(!selectedProvider || !selectedProvider.models || selectedProvider.models.length === 0) && (
                  <p className="text-xs text-red-500 mt-1">
                    This provider has no models. Test the connection in the AI Providers section.
                  </p>
                )}
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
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
                  Create Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CodeSessions;
