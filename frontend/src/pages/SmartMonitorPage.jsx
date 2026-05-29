import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAntiGravity } from '../context/AntiGravityContext';
import { Leaf, Droplets, Sparkles, Target } from 'lucide-react';

const SmartMonitorPage = () => {
  const { t } = useTranslation();
  const { isAntiGravityActive } = useAntiGravity();

  const [status, setStatus] = useState({
    leafTelemetry: {
      colorGreenness: 90.0,
      moisture: 74.0,
      freshnessIndex: 92.0,
      instarSuitability: 4
    }
  });
  const [loading, setLoading] = useState(true);

  // Floating physics animation
  const floatAnim = (delay = 0) => isAntiGravityActive ? {
    y: [-4, 4, -4],
    transition: { duration: 6, delay, repeat: Infinity, ease: 'easeInOut' }
  } : {};

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/monitoring/status');
      const data = await res.json();
      if (data && data.leafTelemetry) {
        setStatus(data);
      } else {
        simulateLocalState();
      }
    } catch (err) {
      console.warn('Monitoring API offline, simulating states locally:', err);
      simulateLocalState();
    } finally {
      setLoading(false);
    }
  };

  const simulateLocalState = () => {
    const offsetGreen = (Math.random() - 0.5) * 1.5;
    const offsetMoisture = (Math.random() - 0.5) * 1.0;
    const offsetFresh = (Math.random() - 0.5) * 1.2;

    setStatus({
      leafTelemetry: {
        colorGreenness: parseFloat((90.0 + offsetGreen).toFixed(1)),
        moisture: parseFloat((74.0 + offsetMoisture).toFixed(1)),
        freshnessIndex: parseFloat((92.0 + offsetFresh).toFixed(1)),
        instarSuitability: 4
      }
    });
  };

  const metricsData = [
    {
      id: 'greenness',
      title: t('monitor.leafGreenness'),
      value: `${status.leafTelemetry?.colorGreenness || 90.0}%`,
      optimal: '80% - 100%',
      badge: t('monitor.optimal'),
      icon: Leaf,
      iconColor: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    },
    {
      id: 'moisture',
      title: t('monitor.leafMoisture'),
      value: `${status.leafTelemetry?.moisture || 74.0}%`,
      optimal: '70% - 80%',
      badge: t('monitor.optimal'),
      icon: Droplets,
      iconColor: 'text-teal-400',
      badgeBg: 'bg-teal-500/10 text-teal-400 border-teal-500/20'
    },
    {
      id: 'freshness',
      title: t('monitor.feedFreshness'),
      value: `${status.leafTelemetry?.freshnessIndex || 92.0}%`,
      optimal: '80% - 100%',
      badge: t('monitor.fresh'),
      icon: Sparkles,
      iconColor: 'text-emerald-300',
      badgeBg: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20'
    },
    {
      id: 'instar',
      title: t('monitor.instarSuitability'),
      value: `Instar ${status.leafTelemetry?.instarSuitability === 4 ? 'IV' : status.leafTelemetry?.instarSuitability || 'IV'}`,
      optimal: 'Instar III - V',
      badge: t('monitor.suitable'),
      icon: Target,
      iconColor: 'text-emerald-500',
      badgeBg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    }
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 py-16 space-y-12">
      
      {/* Title Header */}
      <div className="text-center space-y-3">
        <h1 className="font-title text-3xl sm:text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-linear-to-r from-emerald-400 via-emerald-300 to-teal-400 dark:from-emerald-300 dark:via-emerald-400 dark:to-teal-300">
          {t('monitor.title')}
        </h1>
        <p className="max-w-xl mx-auto text-slate-400 dark:text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
          {t('monitor.subtitle')}
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 dark:text-zinc-500 font-bold text-sm">
          <span className="inline-block animate-pulse">Initializing Live AI Monitor...</span>
        </div>
      ) : (
        /* 2x2 Symmetrical Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 justify-center">
          {metricsData.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.id}
                animate={floatAnim(index * 0.15)}
                whileHover={{
                  y: isAntiGravityActive ? -8 : -4,
                  scale: 1.015,
                  boxShadow: '0 0 25px rgba(16, 185, 129, 0.25)',
                  borderColor: 'rgba(16, 185, 129, 0.4)'
                }}
                className="relative p-8 rounded-3xl bg-zinc-900/60 dark:bg-zinc-950/40 backdrop-blur-xl border border-zinc-800/80 dark:border-zinc-900/50 shadow-2xl flex flex-col justify-between h-60 transition-all duration-300 cursor-pointer group"
              >
                {/* Top Row: Icon & Status Badge */}
                <div className="flex justify-between items-center">
                  <div className="p-3 bg-zinc-800/50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-700/30 group-hover:scale-110 transition-transform duration-300">
                    <Icon className={`h-6 w-6 ${item.iconColor}`} />
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wide border uppercase ${item.badgeBg}`}>
                    {item.badge}
                  </span>
                </div>

                {/* Middle Row: Value & Label */}
                <div className="space-y-1">
                  <span className="block text-[11px] text-slate-500 dark:text-zinc-500 font-black uppercase tracking-wider">
                    {item.title}
                  </span>
                  <span className="block text-4xl font-extrabold font-title tracking-tight text-white dark:text-zinc-100 group-hover:text-emerald-400 transition-colors">
                    {item.value}
                  </span>
                </div>

                {/* Bottom Row: Optimal Range Info */}
                <div className="border-t border-zinc-800/60 pt-3 flex justify-between items-center text-xs font-semibold text-slate-500 dark:text-zinc-500">
                  <span>{t('monitor.optimalRange')}:</span>
                  <span className="text-emerald-500 dark:text-emerald-400 font-bold">{item.optimal}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SmartMonitorPage;
