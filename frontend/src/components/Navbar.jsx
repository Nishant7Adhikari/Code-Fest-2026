import React from 'react';
import { Scale } from 'lucide-react';

export default function Navbar({ currentRole, setCurrentRole }) {
  return (
    <header className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 text-white shadow-lg border-b border-slate-700/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Brand Section */}
        <div className="flex items-center gap-3">
          <div className="bg-amber-600/20 border border-amber-500/30 p-2 rounded-xl">
            <Scale className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">
              Nyaya Sathi <span className="text-amber-400">|</span> न्याय साथी
            </h1>
            <p className="text-[11px] text-slate-400 font-medium tracking-wide uppercase">
              District Court Case Coordination System
            </p>
          </div>
        </div>

        {/* Role Switcher Pill Toggle */}
        <div className="flex bg-slate-800/80 border border-slate-700 rounded-xl p-1 gap-1 self-start sm:self-auto">
          <button
            onClick={() => setCurrentRole('admin')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 ${
              currentRole === 'admin'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            Admin Registry Portal
          </button>
          <button
            onClick={() => setCurrentRole('party')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 ${
              currentRole === 'party'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            Public Party Portal
          </button>
        </div>
      </div>
    </header>
  );
}
