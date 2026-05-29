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

const AppContent = () => {
  const { isAntiGravityActive } = useAntiGravity();
  const [currentView, setCurrentView] = useState('landing');
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [loginRole, setLoginRole] = useState('farmer');

  useEffect(() => {
    // Check if user is already logged in
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const role = localStorage.getItem('userRole');
    if (isLoggedIn && role) {
      if (role === 'buyer') {
        setCurrentView('buyer-dashboard');
      } else {
        setCurrentView('farmer-dashboard');
      }
    }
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
