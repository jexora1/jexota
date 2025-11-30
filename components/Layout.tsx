import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../services/authContext';
import { logOut } from '../services/firebase';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { userProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(!darkMode);

  const handleLogout = async () => {
    await logOut();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path ? 'text-brand-600 dark:text-brand-500' : 'text-gray-500 dark:text-gray-400';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      {/* Top Navigation */}
      <nav className="sticky top-0 z-50 bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-purple-600">
            رأيي - Rayi
          </Link>

          <div className="flex items-center space-x-4">
            <button 
              onClick={toggleDarkMode} 
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
            >
              <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'}`}></i>
            </button>
            
            {userProfile && (
              <div className="relative">
                 <button onClick={() => setMenuOpen(!menuOpen)}>
                    <img 
                      src={userProfile.photoURL} 
                      alt="Profile" 
                      className="w-8 h-8 rounded-full border border-gray-200 dark:border-gray-600 object-cover" 
                    />
                 </button>
                 {menuOpen && (
                   <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5">
                     <button 
                       onClick={handleLogout}
                       className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                     >
                       Sign out
                     </button>
                   </div>
                 )}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6 mb-20">
        {children}
      </main>

      {/* Bottom Navigation (Mobile First) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 pb-safe z-40">
        <div className="max-w-4xl mx-auto grid grid-cols-5 h-16 items-center">
          
          {/* 1. Home */}
          <Link to="/" className={`flex flex-col items-center justify-center h-full ${isActive('/')}`}>
            <i className="fas fa-home text-lg"></i>
            <span className="text-[10px] mt-1">Home</span>
          </Link>
          
          {/* 2. Discover */}
          <Link to="/search" className={`flex flex-col items-center justify-center h-full ${isActive('/search')}`}>
            <i className="fas fa-search text-lg"></i>
            <span className="text-[10px] mt-1">Discover</span>
          </Link>
          
          {/* 3. Create (Centered) */}
          <div className="relative h-full flex items-center justify-center">
             <Link to="/create" className="absolute -top-6">
                <div className="bg-brand-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:bg-brand-700 transition-colors transform hover:scale-105 active:scale-95">
                  <i className="fas fa-plus text-xl"></i>
                </div>
             </Link>
          </div>
          
          {/* 4. Profile */}
          <Link to="/profile" className={`flex flex-col items-center justify-center h-full ${isActive('/profile')}`}>
            <i className="fas fa-user text-lg"></i>
            <span className="text-[10px] mt-1">Profile</span>
          </Link>

          {/* 5. Logout (For symmetry) */}
          <button onClick={handleLogout} className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400 hover:text-red-500">
            <i className="fas fa-sign-out-alt text-lg"></i>
            <span className="text-[10px] mt-1">Logout</span>
          </button>

        </div>
      </div>
    </div>
  );
};

export default Layout;