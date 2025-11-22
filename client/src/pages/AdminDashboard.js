import React, { useState, useEffect } from 'react';
import { FiUsers, FiServer, FiMessageSquare, FiEdit2, FiCheck, FiX } from 'react-icons/fi';
import axios from 'axios';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState({
    isUnlimited: false,
    tokensLeft: 0,
    requestsPerDay: 0
  });
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProviders: 0,
    totalSessions: 0,
    totalTokensUsed: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  useEffect(() => {
    fetchData();
  }, []);
  
  const fetchData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch users
      const usersRes = await axios.get('/api/users');
      setUsers(usersRes.data.data);
      
      // Fetch providers
      const providersRes = await axios.get('/api/ai-providers');
      
      // Calculate stats
      const totalUsers = usersRes.data.count;
      const totalProviders = providersRes.data.count;
      
      // Fetch sessions for token usage stats
      const sessionsRes = await axios.get('/api/code/session');
      const totalSessions = sessionsRes.data.count;
      const totalTokensUsed = sessionsRes.data.data.reduce(
        (total, session) => total + (session.tokensUsed || 0),
        0
      );
      
      setStats({
        totalUsers,
        totalProviders,
        totalSessions,
        totalTokensUsed
      });
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast.error('Failed to load admin data');
      setIsLoading(false);
    }
  };
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };
  
  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      isUnlimited: user.usageLimits?.isUnlimited || false,
      tokensLeft: user.usageLimits?.tokensLeft || 0,
      requestsPerDay: user.usageLimits?.requestsPerDay || 0
    });
    setShowEditModal(true);
  };
  
  const handleUpdateUserLimits = async (e) => {
    e.preventDefault();
    
    try {
      setIsSubmitting(true);
      
      const res = await axios.put(`/api/users/${selectedUser._id}/limits`, formData);
      
      if (res.data.success) {
        toast.success('User limits updated successfully');
        
        // Update the user in the local state
        setUsers(users.map(user => 
          user._id === selectedUser._id 
            ? { ...user, usageLimits: res.data.data }
            : user
        ));
        
        setShowEditModal(false);
      }
    } catch (error) {
      console.error('Error updating user limits:', error);
      toast.error(error.response?.data?.message || 'Failed to update user limits');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6 flex items-center">
          <div className="rounded-full bg-blue-100 p-3 mr-4">
            <FiUsers className="text-blue-600 text-xl" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Users</p>
            <p className="text-2xl font-semibold">
              {isLoading ? (
                <span className="animate-pulse">...</span>
              ) : (
                stats.totalUsers
              )}
            </p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 flex items-center">
          <div className="rounded-full bg-purple-100 p-3 mr-4">
            <FiServer className="text-purple-600 text-xl" />
          </div>
          <div>
            <p className="text-sm text-gray-500">AI Providers</p>
            <p className="text-2xl font-semibold">
              {isLoading ? (
                <span className="animate-pulse">...</span>
              ) : (
                stats.totalProviders
              )}
            </p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 flex items-center">
          <div className="rounded-full bg-green-100 p-3 mr-4">
            <FiMessageSquare className="text-green-600 text-xl" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Code Sessions</p>
            <p className="text-2xl font-semibold">
              {isLoading ? (
                <span className="animate-pulse">...</span>
              ) : (
                stats.totalSessions
              )}
            </p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 flex items-center">
          <div className="rounded-full bg-yellow-100 p-3 mr-4">
            <svg className="text-yellow-600 w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Tokens Used</p>
            <p className="text-2xl font-semibold">
              {isLoading ? (
                <span className="animate-pulse">...</span>
              ) : (
                stats.totalTokensUsed.toLocaleString()
              )}
            </p>
          </div>
        </div>
      </div>
      
      {/* Users Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden mb-8">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">User Management</h2>
          <p className="mt-1 text-sm text-gray-600">
            Manage user accounts and usage limits
          </p>
        </div>
        
        {isLoading ? (
          <div className="text-center py-10">
            <div className="animate-spin mx-auto h-8 w-8 border-t-2 border-b-2 border-blue-600 rounded-full"></div>
            <p className="mt-4 text-gray-600">Loading users...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Plan
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tokens Left
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Daily Requests
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="avatar placeholder mr-3">
                          <div className="bg-gray-600 text-white rounded-full w-8">
                            <span>{user.username.charAt(0).toUpperCase()}</span>
                          </div>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{user.username}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        user.role === 'admin'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        user.usageLimits?.isUnlimited
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {user.usageLimits?.isUnlimited ? 'Unlimited' : 'Limited'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user.usageLimits?.isUnlimited ? (
                        <span className="text-gray-500">∞</span>
                      ) : (
                        <span className={`${
                          user.usageLimits?.tokensLeft < 10000 
                            ? 'text-red-600' 
                            : 'text-gray-900'
                        }`}>
                          {user.usageLimits?.tokensLeft?.toLocaleString() || 0}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user.usageLimits?.isUnlimited ? (
                        <span className="text-gray-500">∞</span>
                      ) : (
                        <span>
                          {user.usageLimits?.requestsPerDay || 0}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => openEditModal(user)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit Limits"
                      >
                        <FiEdit2 />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      
      {/* Edit User Limits Modal */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 overflow-y-auto z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black opacity-50"></div>
          <div className="relative bg-white rounded-lg max-w-md w-full p-6 mx-4">
            <h2 className="text-xl font-semibold mb-4">Edit User Limits</h2>
            <p className="text-gray-600 mb-4">
              User: <span className="font-medium">{selectedUser.username}</span>
            </p>
            
            <form onSubmit={handleUpdateUserLimits}>
              <div className="mb-4">
                <label htmlFor="isUnlimited" className="flex items-center">
                  <input
                    type="checkbox"
                    id="isUnlimited"
                    name="isUnlimited"
                    checked={formData.isUnlimited}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700">Unlimited Plan</span>
                </label>
                <p className="mt-1 text-xs text-gray-500">
                  Users with unlimited plans have no token or request limits.
                </p>
              </div>
              
              {!formData.isUnlimited && (
                <>
                  <div className="mb-4">
                    <label htmlFor="tokensLeft" className="block text-sm font-medium text-gray-700 mb-1">
                      Tokens Remaining
                    </label>
                    <input
                      type="number"
                      id="tokensLeft"
                      name="tokensLeft"
                      value={formData.tokensLeft}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                      min="0"
                    />
                  </div>
                  
                  <div className="mb-4">
                    <label htmlFor="requestsPerDay" className="block text-sm font-medium text-gray-700 mb-1">
                      Daily Requests Limit
                    </label>
                    <input
                      type="number"
                      id="requestsPerDay"
                      name="requestsPerDay"
                      value={formData.requestsPerDay}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-200"
                      min="0"
                    />
                  </div>
                </>
              )}
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 rounded-md text-white hover:bg-blue-700 flex items-center"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <>
                      <FiCheck className="mr-1" /> Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
