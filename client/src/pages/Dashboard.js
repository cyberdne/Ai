import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiCode, FiServer, FiPlus, FiCpu, FiMessageSquare } from 'react-icons/fi';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    sessions: 0,
    providers: 0,
    tokensUsed: 0,
    messagesExchanged: 0
  });
  const [recentSessions, setRecentSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch sessions
        const sessionsRes = await axios.get('/api/code/session');
        setRecentSessions(sessionsRes.data.data.slice(0, 5));
        
        // Fetch providers
        const providersRes = await axios.get('/api/ai-providers');
        
        // Calculate stats
        const totalSessions = sessionsRes.data.count;
        const totalProviders = providersRes.data.count;
        const totalTokensUsed = sessionsRes.data.data.reduce(
          (total, session) => total + (session.tokensUsed || 0),
          0
        );
        const totalMessages = sessionsRes.data.data.reduce(
          (total, session) => total + (session.messages?.length || 0),
          0
        );
        
        setStats({
          sessions: totalSessions,
          providers: totalProviders,
          tokensUsed: totalTokensUsed,
          messagesExchanged: totalMessages
        });
        
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        toast.error('Failed to load dashboard data');
        setIsLoading(false);
      }
    };
    
    fetchDashboardData();
  }, []);
  
  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      
      <div className="mb-8">
        <h2 className="text-lg font-semibold mb-4">Welcome back, {user?.username}!</h2>
        <p className="text-gray-600">
          Start a new coding session or continue where you left off.
        </p>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6 flex items-center">
          <div className="rounded-full bg-blue-100 p-3 mr-4">
            <FiCode className="text-blue-600 text-xl" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Code Sessions</p>
            <p className="text-2xl font-semibold">
              {isLoading ? (
                <span className="animate-pulse">...</span>
              ) : (
                stats.sessions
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
                stats.providers
              )}
            </p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 flex items-center">
          <div className="rounded-full bg-green-100 p-3 mr-4">
            <FiCpu className="text-green-600 text-xl" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Tokens Used</p>
            <p className="text-2xl font-semibold">
              {isLoading ? (
                <span className="animate-pulse">...</span>
              ) : (
                stats.tokensUsed.toLocaleString()
              )}
            </p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 flex items-center">
          <div className="rounded-full bg-yellow-100 p-3 mr-4">
            <FiMessageSquare className="text-yellow-600 text-xl" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Messages</p>
            <p className="text-2xl font-semibold">
              {isLoading ? (
                <span className="animate-pulse">...</span>
              ) : (
                stats.messagesExchanged.toLocaleString()
              )}
            </p>
          </div>
        </div>
      </div>
      
      {/* Usage Limits */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Usage Limits</h2>
        
        {user?.usageLimits?.isUnlimited ? (
          <p className="text-green-600 font-medium">
            You have unlimited access to all features.
          </p>
        ) : (
          <div>
            <div className="mb-4">
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600">Tokens Remaining</span>
                <span className="text-sm font-medium">
                  {user?.usageLimits?.tokensLeft?.toLocaleString()} tokens
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className="bg-blue-600 h-2.5 rounded-full" 
                  style={{ 
                    width: `${Math.min(100, (user?.usageLimits?.tokensLeft / 100000) * 100)}%` 
                  }}
                ></div>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600">Requests Today</span>
                <span className="text-sm font-medium">
                  {user?.usageLimits?.requestsPerDay} requests left
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className="bg-green-500 h-2.5 rounded-full" 
                  style={{ 
                    width: `${Math.min(100, (user?.usageLimits?.requestsPerDay / 100) * 100)}%` 
                  }}
                ></div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Recent Sessions */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Recent Code Sessions</h2>
          <Link 
            to="/code-sessions" 
            className="text-sm text-blue-600 hover:underline"
          >
            View all
          </Link>
        </div>
        
        {isLoading ? (
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        ) : recentSessions.length > 0 ? (
          <div className="space-y-3">
            {recentSessions.map((session) => (
              <Link 
                key={session._id}
                to={`/code-sessions/${session._id}`}
                className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                <div className="flex justify-between">
                  <h3 className="font-medium">{session.title}</h3>
                  <span className="text-sm text-gray-500">
                    {new Date(session.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1 truncate">
                  {session.description || 'No description'}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">No code sessions yet</p>
            <Link
              to="/code-sessions"
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              <FiPlus className="mr-2" />
              Create your first session
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
