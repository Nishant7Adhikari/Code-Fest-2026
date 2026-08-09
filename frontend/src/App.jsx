import React, { useState, useEffect } from 'react';
import PartyPortal from './components/PartyPortal';
import Navbar from './components/Navbar';
import AdminDashboard from './components/AdminDashboard';
import { Toaster } from 'react-hot-toast';

function App() {
  const [currentRole, setCurrentRole] = useState('party'); // 'admin' | 'party'
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col font-sans transition-colors duration-300">
      <Toaster position="top-right" />
      <Navbar 
        currentRole={currentRole} 
        setCurrentRole={setCurrentRole} 
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {currentRole === 'admin' ? (
          <AdminDashboard />
        ) : (
          <PartyPortal />
        )}
      </main>
    </div>
  );
}

export default App;
