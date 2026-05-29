import React, { useState, useEffect } from 'react';
import './i18n'; // Initialize i18n
import { ThemeProvider } from './context/ThemeContext';
import { AntiGravityProvider, useAntiGravity } from './context/AntiGravityContext';
import Navbar from './components/Navbar';
import AntiGravityParticles from './components/AntiGravityParticles';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import FarmerDashboard from './pages/FarmerDashboard';
import NewBatchPage from './pages/NewBatchPage';
import BatchDetailsPage from './pages/BatchDetailsPage';
import SmartMonitorPage from './pages/SmartMonitorPage';
import PriceBoardPage from './pages/PriceBoardPage';
import DatasetManagerPage from './pages/DatasetManagerPage';
import BuyerDashboard from './pages/BuyerDashboard';
import FeedbackSystemPage from './pages/FeedbackSystemPage';

const AppContent = () => {
  const { isAntiGravityActive } = useAntiGravity();
  // Synchronously analyze initial URL & login state to prevent render flashes/redirect issues
  const getInitialView = () => {
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path === '/feedback' || path === '/feedback/' || hash === '#/feedback' || hash === '#feedback' || hash.includes('feedback')) {
      return 'feedback';
    }
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const role = localStorage.getItem('userRole');
    if (isLoggedIn && role) {
      return role === 'buyer' ? 'buyer-dashboard' : 'farmer-dashboard';
    }
    return 'landing';
  };

  const [currentView, setCurrentViewState] = useState(getInitialView);
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [loginRole, setLoginRole] = useState('farmer');

  // Custom routing helper to sync State and URL
  const setCurrentView = (view) => {
    const isStaticServer = window.location.protocol === 'file:' || 
      (window.location.port && window.location.port !== '5173' && window.location.port !== '5000');

    if (view === 'feedback') {
      if (isStaticServer) {
        window.location.hash = '/feedback';
      } else {
        if (window.location.pathname !== '/feedback') {
          window.history.pushState({}, '', '/feedback');
        }
      }
    } else {
      if (isStaticServer) {
        if (window.location.hash.includes('feedback')) {
          window.location.hash = '';
        }
      } else {
        if (window.location.pathname !== '/') {
          window.history.pushState({}, '', '/');
        }
      }
    }
    setCurrentViewState(view);
  };

  useEffect(() => {
    const handleUrlRouting = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      if (path === '/feedback' || path === '/feedback/' || hash === '#/feedback' || hash === '#feedback' || hash.includes('feedback')) {
        setCurrentViewState('feedback');
        return true;
      }
      return false;
    };

    // Listen for back/forward navigation and hash changes
    window.addEventListener('popstate', handleUrlRouting);
    window.addEventListener('hashchange', handleUrlRouting);
    return () => {
      window.removeEventListener('popstate', handleUrlRouting);
      window.removeEventListener('hashchange', handleUrlRouting);
    };
  }, []);

  const handleSelectRole = (role) => {
    setLoginRole(role);
    setCurrentView('login');
  };

  const handleLoginSuccess = (resolvedRole) => {
    if (resolvedRole === 'buyer') {
      setCurrentView('buyer-dashboard');
    } else {
      setCurrentView('farmer-dashboard');
    }
  };

  const renderView = () => {
    switch (currentView) {
      case 'landing':
        return <LandingPage onSelectRole={handleSelectRole} />;
      case 'login':
        return (
          <LoginPage 
            role={loginRole} 
            onLoginSuccess={handleLoginSuccess} 
            onBack={() => setCurrentView('landing')} 
          />
        );
      case 'farmer-dashboard':
        return (
          <FarmerDashboard 
            setCurrentView={setCurrentView} 
            setSelectedBatchId={setSelectedBatchId} 
          />
        );
      case 'new-batch':
        return <NewBatchPage setCurrentView={setCurrentView} />;
      case 'batch-details':
        return (
          <BatchDetailsPage 
            batchId={selectedBatchId} 
            setCurrentView={setCurrentView} 
          />
        );
      case 'smart-monitor':
        return <SmartMonitorPage />;
      case 'price-board':
        return <PriceBoardPage />;
      case 'dataset-manager':
        return <DatasetManagerPage />;
      case 'feedback':
        return <FeedbackSystemPage />;
      case 'buyer-dashboard':
        return (
          <BuyerDashboard 
            setCurrentView={setCurrentView} 
            setSelectedBatchId={setSelectedBatchId} 
          />
        );
      default:
        return <LandingPage onSelectRole={handleSelectRole} />;
    }
  };

  // Determine if we should show standard layout container
  const hideNavbar = currentView === 'landing' || currentView === 'login';

  return (
    <div className={`min-h-screen transition-all duration-500 bg-noise ${
      isAntiGravityActive ? 'shadow-inner' : ''
    }`}>
      {/* Dynamic Background Particles */}
      <AntiGravityParticles />
      
      {/* Main Navbar */}
      <Navbar currentView={currentView} setCurrentView={setCurrentView} />

      {/* Main Content Area */}
      <main className="relative z-10">
        {renderView()}
      </main>

      {/* Footer */}
      {!hideNavbar && (
        <footer className="py-6 text-center text-xs text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider relative z-10 border-t border-slate-200/10 mt-12 bg-white/20 dark:bg-zinc-950/20 backdrop-blur-sm">
          <span>© {new Date().getFullYear()} SilkTrace • Empowering Sericulture • Clean Tech Stack</span>
        </footer>
      )}
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AntiGravityProvider>
        <AppContent />
      </AntiGravityProvider>
    </ThemeProvider>
  );
}

export default App;
