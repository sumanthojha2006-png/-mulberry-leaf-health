import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAntiGravity } from '../context/AntiGravityContext';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { ArrowLeft, Thermometer, Droplets, Sun, CheckCircle2, Star, Calendar, MapPin, User, FileText, Layers } from 'lucide-react';

const BatchDetailsPage = ({ batchId, setCurrentView }) => {
  const { t } = useTranslation();
  const { isAntiGravityActive } = useAntiGravity();

  const [batch, setBatch] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [iotData, setIotData] = useState([]);

  const userRole = localStorage.getItem('userRole') || 'farmer';

  // Float physics
  const floatAnim = isAntiGravityActive ? {
    y: [-5, 5, -5],
    transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' }
  } : {};

  function generateSimulatedIotData(tempStr, humidStr) {
    const baseTemp = parseFloat(tempStr || '28');
    const baseHumid = parseFloat(humidStr || '70');

    const data = [];
    for (let h = 0; h < 24; h += 2) {
      const time = `${h.toString().padStart(2, '0')}:00`;
      // diurnal temperature oscillation (cooler at night/morning, warmer at noon)
      const tempVar = -Math.cos((h - 4) * (Math.PI / 12)) * 3;
      // humidity is inversely related to temperature
      const humidVar = Math.cos((h - 4) * (Math.PI / 12)) * 8;
      // light levels peaking at 12:00
      const lightVal = h >= 6 && h <= 18 ? Math.round(Math.sin((h - 6) * (Math.PI / 12)) * 350) : 0;

      data.push({
        time,
        temp: parseFloat((baseTemp + tempVar).toFixed(1)),
        humidity: parseFloat((baseHumid + humidVar).toFixed(1)),
        light: lightVal
      });
    }
    setIotData(data);
  }

  async function fetchBatchData() {
    setLoading(true);
    try {
      // 1. Fetch batch info
      const res = await fetch(`/api/batch/${batchId}`);
      const data = await res.json();
      setBatch(data);

      // Generate simulated 24h IoT data based on the batch environment
      generateSimulatedIotData(data.temperature, data.humidity);

      // 2. Fetch feedback reviews
      const feedRes = await fetch(`/api/feedback/${batchId}`);
      const feedData = await feedRes.json();
      setFeedbacks(feedData);
    } catch (err) {
      console.warn('Failed to load batch data from API, using cache:', err);
      // Fallback: search in local caches
      const cached = JSON.parse(localStorage.getItem('cocoonBatchesCached')) || [];
      const pending = JSON.parse(localStorage.getItem('pendingBatches')) || [];
      const combined = [...pending, ...cached];

      const matched = combined.find(b => b._id === batchId || String(combined.indexOf(b)) === batchId);
      if (matched) {
        setBatch(matched);
        generateSimulatedIotData(matched.temperature, matched.humidity);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBatchData();
    }, 0);
    return () => clearTimeout(timer);
  }, [batchId]);

  const getAverageRating = () => {
    if (feedbacks.length === 0) return 0;
    const sum = feedbacks.reduce((total, f) => total + f.rating, 0);
    return (sum / feedbacks.length).toFixed(1);
  };

  const handleBack = () => {
    if (userRole === 'buyer') {
      setCurrentView('buyer-dashboard');
    } else {
      setCurrentView('farmer-dashboard');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          <span className="text-slate-400 font-bold text-sm">Loading Traceability Profile...</span>
        </div>
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <h2 className="text-2xl font-bold text-rose-500">Batch Not Found</h2>
        <button onClick={handleBack} className="mt-4 px-4 py-2 bg-slate-200 dark:bg-zinc-800 rounded-xl font-bold">
          {t('global.back')}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 relative bg-noise z-10 space-y-8">
      {/* Back Link */}
      <div>
        <button
          onClick={handleBack}
          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 font-bold transition-all text-sm group"
        >
          <ArrowLeft className="h-4 w-4 transform group-hover:-translate-x-0.5 transition-transform" />
          {t('global.back')}
        </button>
      </div>

      {/* Main Title Banner */}
      <div className="text-left">
        <h1 className="font-title text-3xl font-extrabold text-slate-800 dark:text-zinc-50 flex items-center gap-2">
          <span>📄</span> {t('details.title')}
        </h1>
        <p className="text-slate-500 dark:text-zinc-400 text-sm font-semibold truncate max-w-sm mt-1">
          ID: {batch._id}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Specifications and QR section */}
        <div className="lg:col-span-1 space-y-6">

          {/* QR Code Panel */}
          <motion.div
            animate={floatAnim}
            className="glass-panel p-6 rounded-3xl text-center space-y-4"
          >
            <h3 className="font-title font-extrabold text-slate-800 dark:text-zinc-100">
              {t('details.qrSection')}
            </h3>

            <div className="bg-white p-3.5 rounded-2xl w-fit mx-auto border border-slate-100 shadow-sm">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${batch._id}`}
                alt="Traceability QR"
                className="w-40 h-40"
              />
            </div>

            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              {t('details.qrDesc')}
            </p>
          </motion.div>

          {/* Batch specifications card */}
          <div className="glass-panel p-6 rounded-3xl space-y-4 text-sm">
            <h3 className="font-title font-extrabold text-slate-800 dark:text-zinc-100 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2 flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-emerald-600" />
              Batch Specifications
            </h3>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <User className="h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase">{t('dashboard.thFarmer')}</p>
                  <p className="font-bold text-slate-800 dark:text-zinc-100">{batch.farmerName}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase">{t('dashboard.thDate')}</p>
                  <p className="font-bold text-slate-800 dark:text-zinc-100">{batch.harvestDate}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase">{t('dashboard.thLocation')}</p>
                  <p className="font-bold text-slate-800 dark:text-zinc-100">{batch.location}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Layers className="h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase">{t('dashboard.thQuantity')}</p>
                  <p className="font-bold text-emerald-600 dark:text-emerald-400">{batch.quantity} kg</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Star className="h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase">{t('dashboard.thQuality')}</p>
                  <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${batch.leafQuality === 'Healthy'
                      ? 'text-emerald-700 bg-emerald-100/60 dark:bg-emerald-950/60 dark:text-emerald-400'
                      : batch.leafQuality === 'Medium'
                        ? 'text-amber-700 bg-amber-100/60 dark:bg-amber-950/60 dark:text-amber-400'
                        : 'text-rose-700 bg-rose-100/60 dark:bg-rose-950/60 dark:text-rose-400'
                    }`}>
                    {t(`quality.${batch.leafQuality || 'Healthy'}`)}
                  </span>
                </div>
              </div>

              {batch.qualityNotes && (
                <div className="pt-2 border-t border-slate-200/20">
                  <p className="text-xs text-slate-400 font-bold uppercase">Remarks / Notes</p>
                  <p className="text-slate-600 dark:text-zinc-300 italic">{batch.qualityNotes}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Growth Stages & Recharts Charts */}
        <div className="lg:col-span-2 space-y-6">

          {/* Phase progress visual */}
          <div className="glass-panel p-6 rounded-3xl">
            <h3 className="font-title text-lg font-extrabold text-slate-800 dark:text-zinc-100 mb-6 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2">
              {t('details.phaseTitle')}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[
                { label: t('details.p1'), desc: 'Day 1 - 3' },
                { label: t('details.p2'), desc: 'Day 4 - 20' },
                { label: t('details.p3'), desc: 'Day 21 - 26' },
                { label: t('details.p4'), desc: 'Day 27 - 30' }
              ].map((phase, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/50 dark:border-zinc-800/60 relative flex flex-col justify-between group overflow-hidden">
                  <div className="absolute top-2 right-2 text-slate-200 dark:text-zinc-800 group-hover:text-emerald-500/20 font-black text-3xl select-none transition-colors">
                    0{idx + 1}
                  </div>
                  <div>
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 mb-3" />
                    <p className="font-bold text-slate-800 dark:text-zinc-100 text-xs tracking-tight">{phase.label}</p>
                  </div>
                  <p className="text-xs text-slate-400 dark:text-zinc-500 font-semibold mt-4">{phase.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* IoT Telemetry graph charts */}
          <div className="glass-panel p-6 rounded-3xl">
            <h3 className="font-title text-lg font-extrabold text-slate-800 dark:text-zinc-100 mb-6 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2">
              {t('details.iotSection')}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6 text-sm">
              <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/20 rounded-2xl border border-rose-200/20">
                <Thermometer className="h-5 w-5 text-rose-500" />
                <div>
                  <span className="block text-xs font-bold text-rose-700/80 dark:text-rose-400/80">Avg Temperature</span>
                  <span className="font-black text-slate-700 dark:text-zinc-200">{batch.temperature}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200/20">
                <Droplets className="h-5 w-5 text-emerald-500" />
                <div>
                  <span className="block text-xs font-bold text-emerald-700/80 dark:text-emerald-400/80">Avg Humidity</span>
                  <span className="font-black text-slate-700 dark:text-zinc-200">{batch.humidity}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-2xl border border-amber-200/20">
                <Sun className="h-5 w-5 text-amber-500" />
                <div>
                  <span className="block text-xs font-bold text-amber-700/80 dark:text-amber-400/80">Lux Level (Peak)</span>
                  <span className="font-black text-slate-700 dark:text-zinc-200">340 Lux</span>
                </div>
              </div>
            </div>

            {/* Area Chart visualization */}
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={iotData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorHumid" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(100,116,139,0.1)" />
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(255,255,255,0.95)',
                      borderRadius: '16px',
                      border: 'none',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Area type="monotone" dataKey="temp" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorTemp)" name="Temp (°C)" />
                  <Area type="monotone" dataKey="humidity" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorHumid)" name="Humidity (%)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Feedback Section */}
          <div className="glass-panel p-6 rounded-3xl">
            <div className="flex justify-between items-center mb-6 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2">
              <h3 className="font-title text-lg font-extrabold text-slate-800 dark:text-zinc-100">
                {t('details.feedbackTitle')}
              </h3>

              {feedbacks.length > 0 && (
                <div className="flex items-center gap-1 font-black text-amber-500">
                  <Star className="h-5 w-5 fill-amber-500" />
                  <span>{getAverageRating()} / 5</span>
                  <span className="text-xs text-slate-400 font-semibold">({feedbacks.length})</span>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {feedbacks.map((f, idx) => (
                <div
                  key={f._id || idx}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-950/20 border border-slate-200/30 dark:border-zinc-800/40 text-sm space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${i < f.rating ? 'fill-amber-500' : 'text-slate-300 dark:text-zinc-700'}`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-slate-400 font-semibold">
                      {new Date(f.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-zinc-300 italic">
                    "{f.comment || 'No comment provided.'}"
                  </p>
                </div>
              ))}

              {feedbacks.length === 0 && (
                <div className="py-6 text-center text-slate-400 dark:text-zinc-500 font-medium">
                  {t('details.noFeedback')}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default BatchDetailsPage;
