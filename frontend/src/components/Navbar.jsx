import React from 'react';
import { Scale, Moon, Sun, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar({ currentRole, setCurrentRole, darkMode, setDarkMode }) {
  const { lang, toggleLanguage, t } = useLanguage();

  return (
    <header className="bg-gradient-to-r from-legal-900 via-legal-800 to-legal-900 text-white shadow-lg border-b border-legal-700/50 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Brand Section */}
        <div className="flex items-center gap-3">
          <div className="bg-gold-600/20 border border-gold-500/30 p-2 rounded-xl transition-all duration-300 hover:scale-105">
            <Scale className="w-6 h-6 text-gold-400" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">
              {t('brand_name')}
            </h1>
            <p className="text-[11px] text-slate-400 font-medium tracking-wide uppercase">
              District Court Case Coordination System
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {/* Role Switcher Pill Toggle */}
          <div className="flex bg-legal-800/80 border border-legal-700 rounded-xl p-1 gap-1">
            <button
              onClick={() => setCurrentRole('admin')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 ${
                currentRole === 'admin'
                  ? 'bg-gold-600 text-white shadow-md shadow-gold-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-legal-700/50'
              }`}
            >
              {t('admin_panel')}
            </button>
            <button
              onClick={() => setCurrentRole('party')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 ${
                currentRole === 'party'
                  ? 'bg-gold-600 text-white shadow-md shadow-gold-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-legal-700/50'
              }`}
            >
              {t('party_portal')}
            </button>
          </div>
          
          {/* Language Toggle */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-legal-800/80 border border-legal-700 text-slate-400 hover:text-gold-400 hover:bg-legal-700/50 transition-all duration-300 font-bold text-xs"
            title="Toggle Language"
          >
            <Globe className="w-4 h-4" />
            {lang === 'en' ? 'नेपाली' : 'English'}
          </button>

          {/* Dark Mode Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2.5 rounded-xl bg-legal-800/80 border border-legal-700 text-slate-400 hover:text-gold-400 hover:bg-legal-700/50 transition-all duration-300"
            title={t('dark_mode')}
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
