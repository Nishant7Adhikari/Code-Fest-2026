import React, { useState } from 'react';
import PartyPortal from './components/PartyPortal';
import Navbar from './components/Navbar';
import AdminDashboard from './components/AdminDashboard';

function App() {
  const [currentRole, setCurrentRole] = useState('admin'); // 'admin' | 'party'

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar currentRole={currentRole} setCurrentRole={setCurrentRole} />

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
