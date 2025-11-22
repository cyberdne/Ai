import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { FiMenu, FiX, FiHome, FiCode, FiServer, FiSettings, FiLogOut, FiUser } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

const MainLayout = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  
  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };
  
  const closeSidebarOnMobile = () => {
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };
  
  if (!isAuthenticated) {
    return <Outlet />;
  }
  
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm z-10">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center">
            <button 
              onClick={toggleSidebar} 
              className="mr-2 p-2 rounded-md text-gray-600 hover:bg-gray-200 md:hidden"
            >
              {isSidebarOpen ? <FiX size={24} /> : <FiMenu size={24} />}
            </button>
            <Link to="/dashboard" className="text-xl font-semibold text-blue-600">
              AI Coding Assistant
            </Link>
          </div>
          
          {/* User menu */}
          <div className="flex items-center space-x-4">
            <div className="dropdown dropdown-end">
              <div tabIndex={0} className="flex items-center cursor-pointer">
                <div className="avatar placeholder">
                  <div className="bg-blue-600 text-white rounded-full w-10">
                    <span>{user?.username?.charAt(0).toUpperCase()}</span>
                  </div>
                </div>
              </div>
              <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                <li className="font-medium text-gray-800 px-4 py-2 border-b">
                  {user?.username}
                </li>
                <li>
                  <Link to="/settings" className="flex items-center">
                    <FiSettings className="mr-2" /> Settings
                  </Link>
                </li>
                <li>
                  <button onClick={handleLogout} className="flex items-center text-red-500">
                    <FiLogOut className="mr-2" /> Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </header>
      
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside 
          className={`bg-white w-64 shadow-md z-20 fixed md:static inset-y-0 left-0 transform ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } md:translate-x-0 transition-transform duration-300 ease-in-out overflow-y-auto`}
        >
          <nav className="p-4 space-y-1">
            <Link
              to="/dashboard"
              className={`flex items-center px-4 py-3 rounded-lg ${
                location.pathname === '/dashboard'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
              onClick={closeSidebarOnMobile}
            >
              <FiHome className="mr-3" size={20} />
              Dashboard
            </Link>
            <Link
              to="/code-sessions"
              className={`flex items-center px-4 py-3 rounded-lg ${
                location.pathname.includes('/code-sessions')
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
              onClick={closeSidebarOnMobile}
            >
              <FiCode className="mr-3" size={20} />
              Code Sessions
            </Link>
            <Link
              to="/ai-providers"
              className={`flex items-center px-4 py-3 rounded-lg ${
                location.pathname === '/ai-providers'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
              onClick={closeSidebarOnMobile}
            >
              <FiServer className="mr-3" size={20} />
              AI Providers
            </Link>
            <Link
              to="/settings"
              className={`flex items-center px-4 py-3 rounded-lg ${
                location.pathname === '/settings'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
              onClick={closeSidebarOnMobile}
            >
              <FiSettings className="mr-3" size={20} />
              Settings
            </Link>
            
            {/* Admin link (only shown to admins) */}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className={`flex items-center px-4 py-3 rounded-lg ${
                  location.pathname === '/admin'
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
                onClick={closeSidebarOnMobile}
              >
                <FiUser className="mr-3" size={20} />
                Admin Panel
              </Link>
            )}
          </nav>
        </aside>
        
        {/* Main content */}
        <main 
          className="flex-1 overflow-y-auto p-4 md:p-6"
          onClick={closeSidebarOnMobile}
        >
          <Outlet />
        </main>
      </div>
      
      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-gray-800 bg-opacity-50 z-10 md:hidden"
          onClick={toggleSidebar}
        ></div>
      )}
    </div>
  );
};

export default MainLayout;
