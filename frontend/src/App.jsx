import React, { useState } from 'react';
import PartyPortal from './components/PartyPortal';

function App() {
  const [currentRole, setCurrentRole] = useState('party'); // 'admin' | 'party'

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="bg-slate-900 text-white p-4 flex justify-between items-center shadow-md border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="bg-amber-600 text-white font-extrabold text-xs px-2 py-1 rounded">NYAYA SATHI</span>
          <h1 className="text-xl font-bold tracking-wide">न्याय साथी | District Court System</h1>
        </div>
        <div className="space-x-2">
          <button
            onClick={() => setCurrentRole('admin')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${currentRole === 'admin' ? 'bg-amber-600 text-white shadow-sm' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            Admin Registry Portal
          </button>
          <button
            onClick={() => setCurrentRole('party')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${currentRole === 'party' ? 'bg-amber-600 text-white shadow-sm' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            Public Party Portal
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {currentRole === 'admin' ? (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Registry Staff Dashboard</h2>
            <p className="text-slate-600">Admin dashboard components will render here.</p>
          </div>
        ) : (
          <PartyPortal />
        )}
      </main>
    </div>
  );
}

export default App;
