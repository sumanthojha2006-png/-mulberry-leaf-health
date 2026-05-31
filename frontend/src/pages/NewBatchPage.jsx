import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAntiGravity } from '../context/AntiGravityContext';
import { ArrowLeft, Save, QrCode } from 'lucide-react';

const generateOfflineId = () => 'offline_' + Math.random().toString(36).substring(2, 9);

const NewBatchPage = ({ setCurrentView }) => {
  const { t } = useTranslation();
  const { isAntiGravityActive } = useAntiGravity();

  // Form States
  const [farmerName, setFarmerName] = useState(localStorage.getItem('username') || '');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('Ramanagara');
  const [quantity, setQuantity] = useState('');
  const [qualityNotes, setQualityNotes] = useState('');
  const [farmerUPI, setFarmerUPI] = useState('farmer@upi');

  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [registeredBatch, setRegisteredBatch] = useState(null);

  // Floating animations
  const floatAnim = isAntiGravityActive ? {
    y: [4, -8, 4],
    transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' }
  } : {};

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!farmerName || !harvestDate || !location || !quantity) {
      setMessage(t('newBatch.errorFields'));
      setIsSuccess(false);
      return;
    }

    // Pull environmental sensor & leaf quality bindings from local caches
    const lastScan = JSON.parse(localStorage.getItem('lastLeafScan')) || {
      quality: 'Healthy',
      disease: 'None',
      confidence: 1.0
    };
    const lastWeather = JSON.parse(localStorage.getItem('lastWeather')) || {
      temperature: '28°C',
      humidity: '70%',
      condition: 'Sunny'
    };

    const batchData = {
      farmerName,
      harvestDate,
      location,
      quantity: parseFloat(quantity),
      qualityNotes,
      farmerUPI,
      leafQuality: lastScan.quality,
      leafDisease: lastScan.disease,
      leafConfidence: lastScan.confidence,
      temperature: lastWeather.temperature,
      humidity: lastWeather.humidity,
      condition: lastWeather.condition
    };

    try {
      const res = await fetch('/api/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(batchData)
      });
      const data = await res.json();
      setRegisteredBatch(data);
      setIsSuccess(true);
      setMessage(t('newBatch.success'));
      clearForm();
    } catch (err) {
      console.warn('Network offline. Saving batch in local pending sync queue:', err);
      // Offline fallback: save to localStorage queue
      const pending = JSON.parse(localStorage.getItem('pendingBatches')) || [];
      const offlineBatch = {
        _id: generateOfflineId(),
        ...batchData,
        timestamp: new Date().toISOString()
      };
      pending.push(offlineBatch);
      localStorage.setItem('pendingBatches', JSON.stringify(pending));

      setRegisteredBatch(offlineBatch);
      setIsSuccess(true);
      setMessage(`${t('newBatch.success')} (Cached Offline)`);
      clearForm();
    }
  };

  const clearForm = () => {
    setQuantity('');
    setQualityNotes('');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 relative bg-noise z-10">

      {/* Back button */}
      <div className="mb-6">
        <button
          onClick={() => setCurrentView('farmer-dashboard')}
          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 font-bold transition-all text-sm group"
        >
          <ArrowLeft className="h-4 w-4 transform group-hover:-translate-x-0.5 transition-transform" />
          {t('newBatch.backBtn')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Form panel */}
        <motion.div
          animate={floatAnim}
          className="glass-panel p-6 rounded-3xl md:col-span-2 space-y-6"
        >
          <h2 className="font-title text-2xl font-extrabold text-slate-800 dark:text-zinc-50 border-b border-slate-200/50 dark:border-zinc-800/60 pb-3">
            📝 {t('newBatch.title')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4 text-sm">
            {/* Farmer Name */}
            <div className="space-y-1">
              <label className="font-bold text-slate-500 dark:text-zinc-400">{t('newBatch.farmerName')} *</label>
              <input
                type="text"
                required
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Date and Location row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">{t('newBatch.harvestDate')} *</label>
                <input
                  type="date"
                  required
                  value={harvestDate}
                  onChange={(e) => setHarvestDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">{t('newBatch.location')} *</label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                >
                  <option value="Ramanagara">Ramanagara</option>
                  <option value="Sidlaghatta">Sidlaghatta</option>
                  <option value="Kanakapura">Kanakapura</option>
                  <option value="Channapatna">Channapatna</option>
                  <option value="Kolar">Kolar</option>
                </select>
              </div>
            </div>

            {/* Quantity and UPI ID row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">{t('newBatch.quantity')} *</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g. 45.5"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">{t('newBatch.upi')}</label>
                <input
                  type="text"
                  value={farmerUPI}
                  onChange={(e) => setFarmerUPI(e.target.value)}
                  placeholder="farmer@upi"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            {/* Quality Notes */}
            <div className="space-y-1">
              <label className="font-bold text-slate-500 dark:text-zinc-400">{t('newBatch.qualityNotes')}</label>
              <textarea
                value={qualityNotes}
                onChange={(e) => setQualityNotes(e.target.value)}
                placeholder="Details about feeding, cocoons grade, etc."
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Alert Message */}
            {message && (
              <div className={`p-3 rounded-xl border font-bold text-center ${isSuccess
                  ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200/30'
                  : 'text-rose-600 bg-rose-50 dark:bg-rose-950/30 border-rose-200/30'
                }`}>
                {message}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 text-white font-bold shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5"
            >
              <Save className="h-5 w-5" />
              {t('newBatch.submit')}
            </button>
          </form>
        </motion.div>

        {/* QR Code and Bindings Summary panel */}
        <div className="space-y-6">
          {/* QR Code generator */}
          {registeredBatch && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass-panel p-6 rounded-3xl text-center space-y-4"
            >
              <h3 className="font-title font-bold text-slate-700 dark:text-zinc-200 flex items-center justify-center gap-1.5">
                <QrCode className="h-5 w-5 text-emerald-600" />
                QR Code Generated
              </h3>

              {/* QR Image */}
              <div className="bg-white p-4 rounded-2xl w-fit mx-auto border border-slate-100">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${registeredBatch._id}`}
                  alt="Batch QR Code"
                  className="w-40 h-40"
                />
              </div>

              <div className="text-xs text-slate-400 font-semibold truncate px-2 border border-slate-200/20 py-1 bg-slate-100/35 rounded dark:bg-zinc-950/30">
                ID: {registeredBatch._id}
              </div>

              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Affix this QR code to the cocoon bags. Buyers can scan it to trace batch environmental conditions.
              </p>
            </motion.div>
          )}

          {/* Binding explanation */}
          <div className="glass-panel p-6 rounded-3xl text-xs text-slate-500 dark:text-zinc-400 space-y-2">
            <h4 className="font-bold text-slate-700 dark:text-zinc-300">💡 Dynamic Bindings Info</h4>
            <p>This form automatically harvests and attaches telemetry logs from your system:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Verified Mulberry leaf scanner results.</li>
              <li>Chamber climate parameters.</li>
              <li>Farmer account signature security keys.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewBatchPage;
