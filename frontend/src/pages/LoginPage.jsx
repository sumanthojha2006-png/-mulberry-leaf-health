import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAntiGravity } from '../context/AntiGravityContext';
import { Lock, User, ShieldAlert, ArrowLeft } from 'lucide-react';

const LoginPage = ({ role, onLoginSuccess, onBack }) => {
  const { t } = useTranslation();
  const { isAntiGravityActive } = useAntiGravity();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const isBuyer = role === 'buyer';

  // Floating physics based on Anti-Gravity Mode
  const driftAnimation = isAntiGravityActive
    ? {
        y: [5, -15, 5],
        x: [2, -2, 2],
        transition: { duration: 7, repeat: Infinity, ease: "easeInOut" }
      }
    : {};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(t('login.verifying'));
    setIsError(false);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem('userRole', data.role);
        localStorage.setItem('username', data.username);
        localStorage.setItem('isLoggedIn', 'true');
        
        setMessage(t('login.success'));
        setIsError(false);
        setTimeout(() => {
          onLoginSuccess(data.role);
        }, 800);
      } else {
        setMessage(t('login.failed'));
        setIsError(true);
      }
    } catch (err) {
      console.warn('Server offline, using offline auth fallback:', err);
      // Hardcoded offline credentials check
      const isFarmerMatch = !isBuyer && (
        (username === 'farmer1' && password === 'pass123') || 
        (username === 'farmer2' && password === 'secret456')
      );
      const isBuyerMatch = isBuyer && (
        (username === 'buyer1' && password === 'buyer123') || 
        (username === 'buyer2' && password === 'deal456')
      );

      if (isFarmerMatch || isBuyerMatch) {
        const resolvedRole = isFarmerMatch ? 'farmer' : 'buyer';
        localStorage.setItem('userRole', resolvedRole);
        localStorage.setItem('username', username);
        localStorage.setItem('isLoggedIn', 'true');

        setMessage(`${t('login.success')} (Offline Mode)`);
        setIsError(false);
        setTimeout(() => {
          onLoginSuccess(resolvedRole);
        }, 800);
      } else {
        setMessage(t('login.failed'));
        setIsError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-noise relative">
      <motion.div
        animate={driftAnimation}
        className="max-w-md w-full glass-panel rounded-3xl p-8 relative shadow-2xl overflow-hidden"
      >
        {/* Glow border top based on role */}
        <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${
          isBuyer 
            ? 'from-amber-500 via-orange-500 to-amber-400' 
            : 'from-emerald-500 via-teal-500 to-emerald-400'
        }`} />

        <div className="text-center mb-8">
          <h2 className={`font-title text-3xl font-extrabold ${
            isBuyer ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
          }`}>
            {isBuyer ? t('login.titleBuyer') : t('login.titleFarmer')}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Access your secure SilkTrace console
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Username field */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 flex items-center">
              <User className="h-3.5 w-3.5 mr-1" />
              {t('login.username')}
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t('login.phUser')}
              required
              className={`w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 transition-all ${
                isBuyer 
                  ? 'focus:border-amber-500 focus:ring-amber-500/20' 
                  : 'focus:border-emerald-500 focus:ring-emerald-500/20'
              }`}
            />
          </div>

          {/* Password field */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 flex items-center">
              <Lock className="h-3.5 w-3.5 mr-1" />
              {t('login.password')}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('login.phPass')}
              required
              className={`w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 transition-all ${
                isBuyer 
                  ? 'focus:border-amber-500 focus:ring-amber-500/20' 
                  : 'focus:border-emerald-500 focus:ring-emerald-500/20'
              }`}
            />
          </div>

          {/* Logins info helper */}
          <div className="p-3.5 rounded-2xl bg-slate-100/60 dark:bg-zinc-900/50 border border-slate-200/50 dark:border-zinc-800/50 text-xs text-slate-500 dark:text-zinc-400 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold">Demo credentials:</p>
              <p>Farmer: <code className="bg-slate-200 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-rose-600 dark:text-rose-400">farmer1</code> / <code className="bg-slate-200 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-rose-600 dark:text-rose-400">pass123</code></p>
              <p>Buyer: <code className="bg-slate-200 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-rose-600 dark:text-rose-400">buyer1</code> / <code className="bg-slate-200 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-rose-600 dark:text-rose-400">buyer123</code></p>
            </div>
          </div>

          {/* Alert Message */}
          {message && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`text-center font-bold text-sm py-2 px-3 rounded-xl border ${
                isError 
                  ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/20 border-rose-200/30' 
                  : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200/30'
              }`}
            >
              {message}
            </motion.div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 rounded-xl font-bold text-white shadow-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0 ${
              isBuyer
                ? 'bg-gradient-to-r from-amber-600 to-orange-500 shadow-amber-600/25 hover:shadow-amber-600/35'
                : 'bg-gradient-to-r from-emerald-600 to-teal-500 shadow-emerald-600/25 hover:shadow-emerald-600/35'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {loading ? t('login.verifying') : t('login.submit')}
          </button>
        </form>

        <div className="text-center mt-6">
          <button
            onClick={onBack}
            className="text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 text-sm font-bold inline-flex items-center gap-1.5 group"
          >
            <ArrowLeft className="h-4 w-4 transform group-hover:-translate-x-0.5 transition-transform" />
            {t('login.backToRoles')}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
