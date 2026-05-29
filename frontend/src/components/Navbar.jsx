import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { useAntiGravity } from '../context/AntiGravityContext';
import {
  Sun, Moon, Globe, Orbit, LogOut, Menu, X, Leaf,
  LayoutDashboard, PlusCircle, LineChart, Database, ShoppingCart, Home, TrendingUp, MessageSquare
} from 'lucide-react';

const Navbar = ({ currentView, setCurrentView }) => {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { isAntiGravityActive, toggleAntiGravity } = useAntiGravity();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true' || (currentView !== 'landing' && currentView !== 'login');
  const role = localStorage.getItem('userRole') || 'farmer';

  const changeLanguage = (e) => {
    const lang = e.target.value;
    i18n.changeLanguage(lang);
    localStorage.setItem('selectedLanguage', lang);
  };

  const handleLogout = () => {
    localStorage.clear();
    setCurrentView('landing');
    setIsMobileMenuOpen(false);
  };

  const navLinks = [];

  if (isLoggedIn) {
    if (role === 'farmer') {
      navLinks.push(
        { id: 'farmer-dashboard', label: t('global.home'), icon: Home },
        { id: 'feedback', label: t('global.feedbackSystem'), icon: MessageSquare },
        { id: 'new-batch', label: t('global.newBatch'), icon: PlusCircle },
        { id: 'price-board', label: t('global.priceBoard'), icon: TrendingUp },
        { id: 'smart-monitor', label: t('global.smartMonitor'), icon: LineChart }
      );
    } else if (role === 'buyer') {
      navLinks.push(
        { id: 'buyer-dashboard', label: t('global.buyerMarket'), icon: ShoppingCart },
        { id: 'feedback', label: t('global.feedbackSystem'), icon: MessageSquare }
      );
    } else {
      // General standard / admin role fallback
      navLinks.push(
        { id: 'farmer-dashboard', label: t('global.home'), icon: Home },
        { id: 'feedback', label: t('global.feedbackSystem'), icon: MessageSquare }
      );
    }
  }

  const navigateTo = (viewId) => {
    setCurrentView(viewId);
    setIsMobileMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-slate-200/50 dark:border-zinc-800/50 transition-colors duration-300">
      <div className="max-width-1200 mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center cursor-pointer" onClick={() => navigateTo('landing')}>
            <div className="p-2 bg-emerald-100 dark:bg-emerald-950/60 rounded-xl mr-2 transition-transform duration-300 hover:rotate-12">
              <Leaf className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="font-title text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-linear-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300">
              {t('global.title')}
            </span>
          </div>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = currentView === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => navigateTo(link.id)}
                  className={`flex items-center px-4 py-2 rounded-xl text-sm font-semibold tracking-wide transition-all duration-300 ${isActive
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {link.label}
                </button>
              );
            })}
          </div>

          {/* Controls / Actions (Language, Theme, Anti Gravity, Logout) */}
          <div className="hidden md:flex items-center space-x-3">
            {/* Anti Gravity Toggle */}
            <button
              onClick={toggleAntiGravity}
              title={t('global.antiGravity')}
              className={`p-2.5 rounded-xl border transition-all duration-500 ${isAntiGravityActive
                  ? 'bg-purple-600/10 border-purple-500 text-purple-600 dark:text-purple-400 animate-pulse shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                  : 'border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/60'
                }`}
            >
              <Orbit className={`h-5 w-5 ${isAntiGravityActive ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
            </button>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/60 transition-all duration-300"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* Language Switcher */}
            <div className="relative flex items-center bg-slate-100 dark:bg-zinc-800 rounded-xl px-2 border border-slate-200/50 dark:border-zinc-700/50">
              <Globe className="h-4 w-4 text-slate-400 mr-1" />
              <select
                value={i18n.language}
                onChange={changeLanguage}
                className="bg-transparent text-sm font-bold text-slate-700 dark:text-zinc-200 border-none outline-none py-2 pr-1 cursor-pointer"
              >
                <option value="kn" className="dark:bg-zinc-900">ಕನ್ನಡ</option>
                <option value="en" className="dark:bg-zinc-900">English</option>
              </select>
            </div>

            {/* Logout Button */}
            {isLoggedIn && (
              <button
                onClick={handleLogout}
                className="flex items-center px-4 py-2 rounded-xl text-sm font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all duration-300 border border-rose-200/30"
              >
                <LogOut className="h-4 w-4 mr-2" />
                {t('global.logout')}
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center space-x-2">
            {/* Anti Gravity (Always show on mobile navbar for ease) */}
            <button
              onClick={toggleAntiGravity}
              className={`p-2 rounded-lg ${isAntiGravityActive
                  ? 'bg-purple-600/10 text-purple-600 dark:text-purple-400 border border-purple-500'
                  : 'text-slate-500 dark:text-zinc-400'
                }`}
            >
              <Orbit className={`h-5 w-5 ${isAntiGravityActive ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
            </button>

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/60"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden glass-panel border-t border-slate-200 dark:border-zinc-800 px-4 pt-2 pb-4 space-y-2 transition-all duration-300">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = currentView === link.id;
            return (
              <button
                key={link.id}
                onClick={() => navigateTo(link.id)}
                className={`flex items-center w-full px-4 py-3 rounded-xl text-base font-bold tracking-wide transition-all ${isActive
                    ? 'bg-emerald-600 text-white shadow-lg'
                    : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800/60'
                  }`}
              >
                <Icon className="h-5 w-5 mr-3" />
                {link.label}
              </button>
            );
          })}

          <div className="h-px bg-slate-200 dark:bg-zinc-800 my-2" />

          {/* Mobile settings row */}
          <div className="flex items-center justify-between py-2 px-2">
            {/* Language Selection */}
            <div className="flex items-center bg-slate-100 dark:bg-zinc-800 rounded-xl px-3 py-1.5 border border-slate-200 dark:border-zinc-700">
              <Globe className="h-4 w-4 text-slate-400 mr-2" />
              <select
                value={i18n.language}
                onChange={changeLanguage}
                className="bg-transparent text-sm font-bold text-slate-700 dark:text-zinc-200 border-none outline-none cursor-pointer"
              >
                <option value="kn" className="dark:bg-zinc-900">ಕನ್ನಡ</option>
                <option value="en" className="dark:bg-zinc-900">English</option>
              </select>
            </div>

            {/* Dark Mode toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/60 transition-all"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>

          {isLoggedIn && (
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-4 py-3 rounded-xl text-base font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all border border-rose-200/20"
            >
              <LogOut className="h-5 w-5 mr-3" />
              {t('global.logout')}
            </button>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
