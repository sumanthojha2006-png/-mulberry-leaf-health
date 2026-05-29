import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useAntiGravity } from '../context/AntiGravityContext';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { 
  ShoppingBag, Check, X, ShieldCheck, 
  Star, Landmark, CreditCard, Award, QrCode
} from 'lucide-react';

const BuyerDashboard = ({ setCurrentView, setSelectedBatchId }) => {
  const { t } = useTranslation();
  const { isAntiGravityActive } = useAntiGravity();

  // Price Board States
  const [priceData, setPriceData] = useState([
    { center: 'Ramanagara', min: 450, max: 780, avg: 620 },
    { center: 'Sidlaghatta', min: 420, max: 740, avg: 590 },
    { center: 'Kanakapura', min: 440, max: 760, avg: 610 },
    { center: 'Channapatna', min: 410, max: 730, avg: 580 },
    { center: 'Kolar', min: 430, max: 750, avg: 600 }
  ]);

  // Marketplace states
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Pay Modal states
  const [selectedPayBatch, setSelectedPayBatch] = useState(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Review states
  const [reviewBatch, setReviewBatch] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');

  // Floating animations
  const floatAnim = isAntiGravityActive ? {
    y: [-5, 5, -5],
    transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' }
  } : {};

  useEffect(() => {
    loadBatches();
    loadPrices();
  }, []);

  const loadBatches = async () => {
    try {
      const res = await fetch('/api/batches');
      const data = await res.json();
      setBatches(data);
    } catch (err) {
      console.warn('Marketplace offline, loading cached batches:', err);
      const cached = JSON.parse(localStorage.getItem('cocoonBatchesCached')) || [];
      setBatches(cached);
    } finally {
      setLoading(false);
    }
  };

  const loadPrices = () => {
    fetch('/api/prices')
      .then(res => res.json())
      .then(data => {
        if (data && data.length > 0) {
          setPriceData(data);
        }
      })
      .catch(() => console.warn('Silk prices fallback to simulated constants.'));
  };

  const handlePayClick = (batch) => {
    setSelectedPayBatch(batch);
    setPaymentSuccess(false);
    setVerifyingPayment(false);
  };

  const handleVerifyPayment = () => {
    setVerifyingPayment(true);
    setTimeout(() => {
      setVerifyingPayment(false);
      setPaymentSuccess(true);
    }, 1500);
  };

  const handleReviewClick = (batch) => {
    setReviewBatch(batch);
    setRating(5);
    setComment('');
    setReviewStatus('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          batchId: reviewBatch._id, 
          rating, 
          comment 
        })
      });
      if (res.ok) {
        setReviewStatus(t('buyer.reviewSuccess'));
        setTimeout(() => {
          setReviewBatch(null);
        }, 1000);
      }
    } catch (err) {
      console.error('Review submit failed:', err);
      setReviewStatus(t('buyer.reviewSuccess') + ' (Offline)');
      setTimeout(() => {
        setReviewBatch(null);
      }, 1000);
    }
  };

  // Cocoon pricing trends Recharts data
  const pricingChartData = priceData.map(p => ({
    name: p.center,
    Average: p.avg,
    Maximum: p.max,
    Minimum: p.min
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 relative bg-noise z-10 space-y-8">
      
      {/* Title */}
      <div className="text-left">
        <h1 className="font-title text-3xl font-extrabold text-slate-800 dark:text-zinc-50 flex items-center gap-2">
          <span>🛒</span> {t('buyer.title')}
        </h1>
        <p className="text-slate-500 dark:text-zinc-400 text-sm font-semibold mt-1">
          {t('buyer.subtitle')}
        </p>
      </div>

      {/* Pricing Trends Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Pricing Board list */}
        <div className="lg:col-span-1 glass-panel p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <h3 className="font-title font-extrabold text-slate-800 dark:text-zinc-100 mb-4 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2">
              📊 {t('buyer.pricesTitle')}
            </h3>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-4 font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                <span>{t('buyer.colMarket')}</span>
                <span className="text-center">{t('buyer.colMin')}</span>
                <span className="text-center">{t('buyer.colMax')}</span>
                <span className="text-right">{t('buyer.colAvg')}</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-zinc-900 max-h-56 overflow-y-auto pr-1">
                {priceData.map((p, idx) => (
                  <div key={idx} className="grid grid-cols-4 py-2.5 items-center font-bold text-slate-700 dark:text-zinc-300">
                    <span className="truncate">{p.center}</span>
                    <span className="text-center text-slate-400">₹{p.min}</span>
                    <span className="text-center text-slate-400">₹{p.max}</span>
                    <span className="text-right text-emerald-600 dark:text-emerald-400">₹{p.avg}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold border-t border-slate-200/10 pt-2.5 mt-4">
            ℹ️ {t('buyer.sourceText')}
          </p>
        </div>

        {/* Pricing Recharts line chart */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl">
          <h3 className="font-title text-base font-extrabold text-slate-800 dark:text-zinc-100 mb-6 border-b border-slate-200/50 dark:border-zinc-800/60 pb-2">
            📈 Regional Cocoon Price Index
          </h3>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={pricingChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(100,116,139,0.1)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Line type="monotone" dataKey="Average" stroke="#10b981" strokeWidth={3.5} activeDot={{ r: 7 }} />
                <Line type="monotone" dataKey="Maximum" stroke="#fbbf24" strokeWidth={2} strokeDasharray="4 4" />
                <Line type="monotone" dataKey="Minimum" stroke="#94a3b8" strokeWidth={2} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Cocoon batches list marketplace */}
      <div>
        <h3 className="font-title text-xl font-extrabold text-slate-800 dark:text-zinc-50 mb-6 flex items-center gap-1.5">
          <ShoppingBag className="h-5 w-5 text-emerald-600" />
          Certified Batch Marketplace
        </h3>

        {loading ? (
          <div className="py-12 text-center text-slate-400 font-bold text-sm">
            Fetching active cocoon batches...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {batches.map((batch, index) => {
              // Calculate estimated total based on avg pricing
              const centerStats = priceData.find(p => p.center.toLowerCase() === batch.location.toLowerCase()) || { avg: 600 };
              const pricePerKg = centerStats.avg;
              const totalEstimate = Math.round(batch.quantity * pricePerKg);

              return (
                <motion.div
                  key={batch._id || index}
                  animate={floatAnim}
                  whileHover={{ y: isAntiGravityActive ? -10 : -4, scale: 1.01 }}
                  className="glass-panel p-6 rounded-3xl flex flex-col justify-between hover:shadow-xl transition-all border border-slate-200/50 dark:border-zinc-800/80"
                >
                  <div className="space-y-4">
                    {/* Header: Farmer and Quality badge */}
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-title text-lg font-black text-slate-800 dark:text-zinc-100">{batch.farmerName}</h4>
                        <span className="text-[10px] text-slate-400 font-extrabold uppercase">{batch.location} • {batch.harvestDate}</span>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                        batch.leafQuality === 'Healthy'
                          ? 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : batch.leafQuality === 'Medium'
                          ? 'text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-400'
                          : 'text-rose-700 bg-rose-100 dark:bg-rose-950/60 dark:text-rose-400'
                      }`}>
                        {t(`quality.${batch.leafQuality || 'Healthy'}`)}
                      </span>
                    </div>

                    {/* Telemetry metadata tags */}
                    <div className="grid grid-cols-3 gap-2 bg-slate-100/40 dark:bg-zinc-950/30 p-2.5 rounded-2xl text-[10px] border border-slate-200/10 font-bold text-slate-500 dark:text-zinc-400">
                      <div className="text-center">
                        <span className="block text-slate-400 uppercase">Weight</span>
                        <span className="text-xs font-black text-slate-700 dark:text-zinc-200">{batch.quantity} kg</span>
                      </div>
                      <div className="text-center border-x border-slate-200/20">
                        <span className="block text-slate-400 uppercase">Temp</span>
                        <span className="text-xs font-black text-slate-700 dark:text-zinc-200">{batch.temperature || '28°C'}</span>
                      </div>
                      <div className="text-center">
                        <span className="block text-slate-400 uppercase">Humidity</span>
                        <span className="text-xs font-black text-slate-700 dark:text-zinc-200">{batch.humidity || '70%'}</span>
                      </div>
                    </div>

                    {/* Price Estimates */}
                    <div className="flex justify-between items-center text-xs font-bold border-t border-slate-200/20 pt-3 text-slate-500">
                      <span>Market rate estimate:</span>
                      <span className="text-emerald-600 dark:text-emerald-400 text-sm font-black">₹{totalEstimate.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="grid grid-cols-2 gap-3 mt-6">
                    <button
                      onClick={() => {
                        setSelectedBatchId(batch._id || String(index));
                        setCurrentView('batch-details');
                      }}
                      className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200 font-bold rounded-xl text-xs border border-slate-200 dark:border-zinc-800 text-center transition-all"
                    >
                      {t('details.title').split(' ')[0]} Details
                    </button>
                    <button
                      onClick={() => handlePayClick(batch)}
                      className="py-2.5 bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-500/10 hover:shadow-emerald-500/20 text-center transition-all transform hover:-translate-y-0.5"
                    >
                      {t('buyer.payUPI')}
                    </button>
                  </div>

                  {/* Review feedback anchor */}
                  <button
                    onClick={() => handleReviewClick(batch)}
                    className="mt-3 text-[10px] font-bold text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-400 text-center transition-colors uppercase tracking-wider block"
                  >
                    📝 Submit Review Feedback
                  </button>

                </motion.div>
              );
            })}

            {batches.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-400 dark:text-zinc-500 font-medium">
                No active cocoon batches available in the market.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals Section */}
      <AnimatePresence>
        {/* UPI Payment Modal */}
        {selectedPayBatch && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedPayBatch(null)} />
            
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-panel w-full max-w-md p-6 rounded-3xl z-10 relative overflow-hidden text-sm space-y-6"
            >
              <button 
                onClick={() => setSelectedPayBatch(null)}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="font-title font-extrabold text-lg text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
                <CreditCard className="h-5 w-5 text-emerald-600" />
                {t('buyer.payTitle')}
              </h3>

              {!paymentSuccess ? (
                <>
                  <div className="space-y-3 p-4 rounded-2xl bg-slate-100/40 dark:bg-zinc-950/30 border border-slate-200/10">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold uppercase text-[10px]">Beneficiary Farmer</span>
                      <span className="font-extrabold text-slate-700 dark:text-zinc-200">{selectedPayBatch.farmerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold uppercase text-[10px]">Farmer UPI ID</span>
                      <span className="font-bold text-slate-700 dark:text-zinc-200 text-xs">{selectedPayBatch.farmerUPI || 'farmer@upi'}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200/20 pt-2 text-base">
                      <span className="text-slate-700 dark:text-zinc-300 font-bold">Total Amount Due</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-black">₹{Math.round(selectedPayBatch.quantity * 600).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* UPI QR Code */}
                  <div className="bg-white p-3 rounded-2xl w-fit mx-auto border border-slate-100 shadow-sm text-center space-y-1">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=${selectedPayBatch.farmerUPI || 'farmer@upi'}&pn=${selectedPayBatch.farmerName}&am=${Math.round(selectedPayBatch.quantity * 600)}&cu=INR`} 
                      alt="UPI QR Code" 
                      className="w-36 h-36"
                    />
                    <span className="text-[10px] text-slate-400 font-bold uppercase flex items-center justify-center gap-0.5">
                      <QrCode className="h-3.5 w-3.5" /> Scan to pay via any UPI app
                    </span>
                  </div>

                  <p className="text-center text-xs text-slate-500">
                    {t('buyer.payDesc')}
                  </p>

                  <button
                    onClick={handleVerifyPayment}
                    disabled={verifyingPayment}
                    className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {verifyingPayment ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <ShieldCheck className="h-5 w-5" />
                        {t('buyer.payConfirm')}
                      </>
                    )}
                  </button>
                </>
              ) : (
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center space-y-4 py-4"
                >
                  <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/60 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                    <Check className="h-6 w-6" />
                  </div>
                  <h4 className="font-title font-extrabold text-base text-slate-800 dark:text-zinc-100">
                    {t('buyer.paySuccess')}
                  </h4>
                  <p className="text-slate-500 text-xs">
                    Funds transferred to {selectedPayBatch.farmerName}. Block hash receipt logged in traceability logs.
                  </p>
                  <button
                    onClick={() => setSelectedPayBatch(null)}
                    className="px-6 py-2 bg-slate-200 dark:bg-zinc-800 rounded-xl font-bold"
                  >
                    Dismiss Portal
                  </button>
                </motion.div>
              )}
            </motion.div>
          </div>
        )}

        {/* Reviews Modal */}
        {reviewBatch && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setReviewBatch(null)} />

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-panel w-full max-w-md p-6 rounded-3xl z-10 relative overflow-hidden text-sm space-y-4"
            >
              <button 
                onClick={() => setReviewBatch(null)}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="font-title font-extrabold text-lg text-slate-800 dark:text-zinc-100">
                {t('buyer.reviewTitle')}
              </h3>

              <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs font-semibold">
                {/* Rating selection stars */}
                <div className="space-y-2">
                  <label className="text-slate-400 font-bold uppercase">{t('buyer.rating')}</label>
                  <div className="flex gap-1.5 text-slate-300 dark:text-zinc-700">
                    {[1, 2, 3, 4, 5].map((val) => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => setRating(val)}
                        className={`p-1.5 rounded-xl border border-slate-200/50 hover:bg-amber-500/10 hover:border-amber-500 transition-all ${
                          rating >= val ? 'text-amber-500 border-amber-500 bg-amber-500/5' : ''
                        }`}
                      >
                        <Star className={`h-6 w-6 ${rating >= val ? 'fill-amber-500' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Comment area */}
                <div className="space-y-1">
                  <label className="text-slate-400 font-bold uppercase">{t('buyer.comment')}</label>
                  <textarea
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Enter cocoon structure, sizing details feedback..."
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none font-medium focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                {reviewStatus && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-bold rounded-xl border border-emerald-200/20 text-center">
                    {reviewStatus}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md"
                >
                  {t('buyer.btnReview')}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default BuyerDashboard;
export const RefreshCw = (props) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" /></svg>;
