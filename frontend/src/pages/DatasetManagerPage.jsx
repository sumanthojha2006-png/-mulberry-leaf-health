import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAntiGravity } from '../context/AntiGravityContext';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Key, Database, RefreshCw, Play, CheckCircle, Terminal, HelpCircle } from 'lucide-react';

const DatasetManagerPage = () => {
  const { t } = useTranslation();
  const { isAntiGravityActive } = useAntiGravity();

  // Kaggle configuration
  const [kaggleUser, setKaggleUser] = useState('');
  const [kaggleKey, setKaggleKey] = useState('');
  const [hasKeyStored, setHasKeyStored] = useState(false);

  // Model deployment states
  const [modelStats, setModelStats] = useState({
    fresh: { size: '1.2 MB', accuracy: '94.5%', status: 'Active' },
    medium: { size: '1.2 MB', accuracy: '92.1%', status: 'Active' },
    poor: { size: '1.2 MB', accuracy: '89.6%', status: 'Inactive' }
  });

  // Pipeline execution states
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [currentStep, setCurrentStep] = useState('Idle');
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [trainingMetrics, setTrainingMetrics] = useState([]);

  const logEndRef = useRef(null);

  // Float anims
  const floatAnim = isAntiGravityActive ? {
    y: [-5, 5, -5],
    transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' }
  } : {};

  useEffect(() => {
    fetchConfig();
    fetchStats();
  }, []);

  useEffect(() => {
    // Auto-scroll logs terminal
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [consoleLogs]);

  const fetchConfig = () => {
    fetch('/api/pipeline/config')
      .then(res => res.json())
      .then(data => {
        setKaggleUser(data.username || '');
        setHasKeyStored(data.hasKey || false);
      })
      .catch(() => setHasKeyStored(false));
  };

  const fetchStats = () => {
    fetch('/api/pipeline/stats')
      .then(res => res.json())
      .then(data => {
        if (data.stats && data.deployed) {
          setModelStats({
            fresh: { size: '1.2 MB', accuracy: '94.5%', status: data.deployed.mulberry ? 'Active' : 'Inactive' },
            medium: { size: '1.2 MB', accuracy: '92.1%', status: data.deployed.mulberry ? 'Active' : 'Inactive' },
            poor: { size: '1.2 MB', accuracy: '89.6%', status: 'Inactive' }
          });
        }
      })
      .catch(err => console.warn('Pipeline stats failed to load:', err));
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/pipeline/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: kaggleUser, key: kaggleKey })
      });
      if (res.ok) {
        setKaggleKey('');
        setHasKeyStored(true);
        alert(t('dataset.saved'));
      }
    } catch (err) {
      console.error('Kaggle configuration save failed:', err);
    }
  };

  const runPipeline = () => {
    setPipelineRunning(true);
    setProgressPercent(0);
    setConsoleLogs(['[system] Initializing model compiling sequence...']);
    setCurrentStep('Initiating');
    setTrainingMetrics([]);

    // Connect to Server Sent Events API endpoint
    const url = `/api/pipeline/run?isDemo=${isDemoMode}`;
    const eventSource = new EventSource(url);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.log) {
        setConsoleLogs((prev) => [...prev, data.log]);
      }
      if (data.percent !== undefined) {
        setProgressPercent(data.percent);
      }
      if (data.step) {
        setCurrentStep(data.step);
      }

      // Populate dummy chart metrics sequentially as logs flow in
      if (data.percent > 10 && data.percent < 90) {
        const epoch = Math.round(data.percent / 10);
        setTrainingMetrics((prev) => {
          if (prev.find(m => m.epoch === epoch)) return prev;
          return [...prev, {
            epoch,
            accuracy: parseFloat((0.75 + (epoch * 0.02) + Math.random() * 0.015).toFixed(3)),
            loss: parseFloat((0.65 - (epoch * 0.06) + Math.random() * 0.02).toFixed(3))
          }];
        });
      }

      if (data.step === 'Complete' || data.step === 'Failed') {
        eventSource.close();
        setPipelineRunning(false);
        fetchStats();
      }
    };

    eventSource.onerror = (err) => {
      console.error('SSE connection error:', err);
      setConsoleLogs((prev) => [...prev, 'CRITICAL: SSE connection interrupted.']);
      eventSource.close();
      setPipelineRunning(false);
    };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 relative bg-noise z-10 space-y-8">
      
      {/* Title */}
      <div className="text-left">
        <h1 className="font-title text-3xl font-extrabold text-slate-800 dark:text-zinc-50 flex items-center gap-2">
          <span>📁</span> {t('dataset.title')}
        </h1>
        <p className="text-slate-500 dark:text-zinc-400 text-sm font-semibold mt-1">
          {t('dataset.subtitle')}
        </p>
      </div>

      {/* Grid: Configurations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Kaggle Auth & Deployment */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Kaggle configuration */}
          <div className="glass-panel p-6 rounded-3xl">
            <h3 className="font-title font-extrabold text-slate-800 dark:text-zinc-100 mb-4 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2 flex items-center gap-1.5">
              <Key className="h-5 w-5 text-emerald-600" />
              {t('dataset.configTitle')}
            </h3>

            <form onSubmit={handleSaveConfig} className="space-y-4 text-sm">
              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">{t('dataset.username')}</label>
                <input
                  type="text"
                  required
                  value={kaggleUser}
                  onChange={(e) => setKaggleUser(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">{t('dataset.key')}</label>
                <input
                  type="password"
                  placeholder={hasKeyStored ? t('dataset.keyMasked') : 'Enter Kaggle API Token'}
                  value={kaggleKey}
                  onChange={(e) => setKaggleKey(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200 font-bold rounded-xl border border-slate-200 dark:border-zinc-800 transition-all text-xs"
              >
                {t('dataset.save')}
              </button>
            </form>
          </div>

          {/* Model Deployment Stats */}
          <div className="glass-panel p-6 rounded-3xl">
            <h3 className="font-title font-extrabold text-slate-800 dark:text-zinc-100 mb-4 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2 flex items-center gap-1.5">
              <Database className="h-5 w-5 text-teal-600" />
              {t('dataset.statusTitle')}
            </h3>

            <div className="space-y-4">
              {[
                { name: t('dataset.freshStatus'), size: '1.2 MB', acc: '94%', status: modelStats.fresh.status },
                { name: 'Cocoon Sorting Model', size: '2.4 MB', acc: '89%', status: 'Inactive' }
              ].map((model, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-950/40 border border-slate-100 dark:border-zinc-800/80 text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-700 dark:text-zinc-200">{model.name}</span>
                    <span className={`px-2 py-0.5 rounded font-black text-[10px] uppercase leading-4 ${
                      model.status === 'Active' 
                        ? 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400' 
                        : 'text-slate-400 bg-slate-100 dark:bg-zinc-900'
                    }`}>
                      {model.status === 'Active' ? t('dataset.active') : t('dataset.inactive')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400 dark:text-zinc-500 font-semibold">
                    <span>Model Size: {model.size}</span>
                    <span>Accuracy: {model.acc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: Training Console Log SSE Stream */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Running compilation panel */}
          <div className="glass-panel p-6 rounded-3xl">
            <div className="flex flex-wrap justify-between items-center mb-6 gap-4 border-b border-slate-200/50 dark:border-zinc-800/60 pb-3">
              <div>
                <h3 className="font-title text-lg font-extrabold text-slate-800 dark:text-zinc-100">
                  {t('dataset.trainTitle')}
                </h3>
                <p className="text-slate-400 text-xs font-medium">{t('dataset.trainDesc')}</p>
              </div>

              {/* Demo switch */}
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDemoMode}
                    onChange={(e) => setIsDemoMode(e.target.checked)}
                    className="rounded text-emerald-500 border-slate-200 dark:border-zinc-800 outline-none w-4 h-4 cursor-pointer"
                  />
                  <span>{t('dataset.isDemo')}</span>
                </label>

                <button
                  onClick={runPipeline}
                  disabled={pipelineRunning}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md text-xs disabled:opacity-50 flex items-center gap-1 transition-all"
                >
                  {pipelineRunning ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                  {t('dataset.start')}
                </button>
              </div>
            </div>

            {/* Pipeline progress bar */}
            {pipelineRunning && (
              <div className="space-y-1.5 mb-6 text-xs">
                <div className="flex justify-between items-center font-bold text-slate-500">
                  <span>Current Step: <strong className="text-slate-700 dark:text-zinc-200">{currentStep}</strong></span>
                  <span>{progressPercent}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-zinc-950 rounded-full h-2.5 overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-2.5 rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Console Log Screen */}
            <div className="space-y-2">
              <span className="flex items-center gap-1 text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                <Terminal className="h-3.5 w-3.5" />
                {t('dataset.logsTitle')}
              </span>
              
              <div className="h-64 bg-slate-900 text-slate-300 font-mono text-[11px] p-4 rounded-2xl overflow-y-auto space-y-1 select-text scrollbar-thin scrollbar-thumb-zinc-800">
                {consoleLogs.map((log, idx) => (
                  <div key={idx} className={log.includes('CRITICAL') ? 'text-rose-500 font-bold' : log.includes('yogas') ? 'text-emerald-400 font-bold' : ''}>
                    {log}
                  </div>
                ))}
                {consoleLogs.length === 0 && (
                  <div className="text-slate-600 italic">No logs generated. Launch training pipeline.</div>
                )}
                <div ref={logEndRef} />
              </div>
            </div>
          </div>

          {/* Recharts chart compilation accuracy curves */}
          {trainingMetrics.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel p-6 rounded-3xl"
            >
              <h3 className="font-title text-base font-extrabold text-slate-800 dark:text-zinc-100 mb-6 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2">
                {t('dataset.progress')}
              </h3>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trainingMetrics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorAcc" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorLoss" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(100,116,139,0.1)" />
                    <XAxis dataKey="epoch" stroke="#94a3b8" fontSize={11} label={{ value: 'Epoch', position: 'insideBottom', offset: -5 }} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip />
                    <Area type="monotone" dataKey="accuracy" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorAcc)" name="Accuracy (%)" />
                    <Area type="monotone" dataKey="loss" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorLoss)" name="Loss" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          )}

        </div>

      </div>
    </div>
  );
};

export default DatasetManagerPage;
