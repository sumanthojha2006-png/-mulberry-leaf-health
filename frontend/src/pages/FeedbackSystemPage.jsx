import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useAntiGravity } from '../context/AntiGravityContext';
import {
  MessageSquare, Star, Send, UploadCloud, Trash2,
  CheckCircle, Clock, AlertTriangle, MessageCircle, BarChart3, ShieldCheck
} from 'lucide-react';

// Default initial mock entries
const defaultFeedbacks = [
  {
    id: 'fb-1',
    name: 'Ramesh Gowda',
    email: 'ramesh.gowda@gmail.com',
    type: 'typeFeature',
    rating: 5,
    comment: 'Adding more local languages like Kannada makes it very helpful to work in Sidlaghatta. Awesome scanner accuracy!',
    date: '2026-05-28',
    status: 'statusResolved',
    screenshot: null,
    adminReply: 'Thank you for the kind words! We have launched full Kannada localization support across the dashboard.'
  },
  {
    id: 'fb-2',
    name: 'Buyer Suresh',
    email: 'suresh.buyer@outlook.com',
    type: 'typeBug',
    rating: 3,
    comment: 'The humidity telemetry line chart takes a few seconds to update after changing presets.',
    date: '2026-05-27',
    status: 'statusReview',
    screenshot: null,
    adminReply: 'We are optimizing the WebSockets fallback and cache sync pipeline to speed up the chart updates.'
  },
  {
    id: 'fb-3',
    name: 'Anitha K.',
    email: 'anitha.kolar@gmail.com',
    type: 'typeData',
    rating: 4,
    comment: 'Sidlaghatta market prices shown are slightly delayed by 1 hour compared to local market boards.',
    date: '2026-05-26',
    status: 'statusPending',
    screenshot: null,
    adminReply: ''
  }
];

const FeedbackSystemPage = () => {
  const { t } = useTranslation();
  const { isAntiGravityActive } = useAntiGravity();

  // Retrieve user info
  const userRole = localStorage.getItem('userRole') || 'farmer';
  const username = localStorage.getItem('username') || 'user';

  // Custom mock admin switch for testing admin capabilities in-app
  const [isAdminMode, setIsAdminMode] = useState(userRole === 'admin');

  // Form States
  const [name, setName] = useState(username);
  const [email, setEmail] = useState(`${username}@gmail.com`);
  const [feedbackType, setFeedbackType] = useState('typeGeneral');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [screenshot, setScreenshot] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Status and feedback data list
  const [feedbacks, setFeedbacks] = useState(() => {
    const saved = localStorage.getItem('feedback_list');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse feedback_list:", e);
      }
    }
    localStorage.setItem('feedback_list', JSON.stringify(defaultFeedbacks));
    return defaultFeedbacks;
  });

  // Active hover rating state
  const [hoverRating, setHoverRating] = useState(0);

  // Admin replies state mapping feedback item id to input text
  const [replies, setReplies] = useState({});

  // Floating physics animation
  const floatAnim = (delay = 0) => isAntiGravityActive ? {
    y: [-4, 4, -4],
    transition: { duration: 6, delay, repeat: Infinity, ease: 'easeInOut' }
  } : {};

  // Sync to local storage
  const saveFeedbacksToLocalStorage = (list) => {
    setFeedbacks(list);
    localStorage.setItem('feedback_list', JSON.stringify(list));
  };

  // Handle mock image upload (base64)
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setScreenshot(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Form submission handler
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !email || !comment) return;

    const newFeedback = {
      id: 'fb-' + Math.random().toString(36).substring(2, 9),
      name,
      email,
      type: feedbackType,
      rating,
      comment,
      date: new Date().toISOString().split('T')[0],
      status: 'statusPending',
      screenshot,
      adminReply: ''
    };

    const updated = [newFeedback, ...feedbacks];
    saveFeedbacksToLocalStorage(updated);

    // Toast Alert
    setToastMessage(t('feedback.successToast', 'Feedback submitted successfully!'));
    setTimeout(() => setToastMessage(''), 4000);

    // Reset fields (except name/email for ease of use)
    setComment('');
    setFeedbackType('typeGeneral');
    setRating(5);
    setScreenshot(null);
  };

  // Admin Actions: Change Status
  const handleUpdateStatus = (id, newStatus) => {
    const updated = feedbacks.map(item => {
      if (item.id === id) {
        return { ...item, status: newStatus };
      }
      return item;
    });
    saveFeedbacksToLocalStorage(updated);
  };

  // Admin Actions: Update Admin Reply
  const handleUpdateReply = (id, replyText) => {
    const updated = feedbacks.map(item => {
      if (item.id === id) {
        return { ...item, adminReply: replyText };
      }
      return item;
    });
    saveFeedbacksToLocalStorage(updated);
  };

  // Compute Statistics
  const totalReceived = feedbacks.length;
  const pendingCount = feedbacks.filter(f => f.status === 'statusPending' || f.status === 'statusReview').length;
  const resolvedCount = feedbacks.filter(f => f.status === 'statusResolved').length;

  // Star Rating renderer helper
  const renderStars = (count, interactive = false, currentVal = 0, onSelect = () => { }) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = interactive
            ? (hoverRating ? star <= hoverRating : star <= currentVal)
            : star <= count;
          return (
            <button
              key={star}
              type={interactive ? 'button' : 'span'}
              onClick={() => interactive && onSelect(star)}
              onMouseEnter={() => interactive && setHoverRating(star)}
              onMouseLeave={() => interactive && setHoverRating(0)}
              disabled={!interactive}
              className={`transition-all duration-150 ${interactive ? 'cursor-pointer transform hover:scale-125' : ''
                } ${isFilled ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]' : 'text-slate-300 dark:text-zinc-700'}`}
            >
              <Star className="h-5 w-5 fill-current" />
            </button>
          );
        })}
      </div>
    );
  };

  // Status badge config
  const getStatusBadge = (statusKey) => {
    switch (statusKey) {
      case 'statusResolved':
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500',
          icon: CheckCircle,
          label: t('feedback.statusResolved', 'Resolved')
        };
      case 'statusReview':
        return {
          bg: 'bg-blue-500/10 border-blue-500/30 text-blue-500',
          icon: Clock,
          label: t('feedback.statusReview', 'In Review')
        };
      case 'statusPending':
      default:
        return {
          bg: 'bg-amber-500/10 border-amber-500/30 text-amber-500',
          icon: AlertTriangle,
          label: t('feedback.statusPending', 'Pending')
        };
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-10 relative bg-noise z-10">

      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/50 dark:border-zinc-800/60 pb-6">
        <div>
          <h1 className="font-title text-3xl font-extrabold text-transparent bg-clip-text bg-linear-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-400 flex items-center gap-3">
            <MessageSquare className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
            <span>{t('feedback.title', 'Feedback System')}</span>
          </h1>
          <p className="text-slate-500 dark:text-zinc-400 text-sm font-semibold mt-1">
            {t('feedback.subtitle', 'Help us improve the platform with your suggestions and experience.')}
          </p>
        </div>

        {/* Dynamic Admin Toggle for testing */}
        <button
          onClick={() => setIsAdminMode(!isAdminMode)}
          className={`flex items-center gap-1.5 px-4 py-2 border rounded-xl text-xs font-bold transition-all shadow-md ${isAdminMode
            ? 'bg-purple-600/10 border-purple-500 text-purple-600 dark:text-purple-400'
            : 'bg-zinc-800/40 border-zinc-700/60 text-slate-400 hover:text-white'
            }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>{isAdminMode ? 'Admin Console: ON' : 'Switch to Admin View'}</span>
        </button>
      </div>

      {/* Top Banner Notice */}
      <div className="p-4 rounded-3xl bg-emerald-600/10 dark:bg-emerald-950/20 border border-emerald-500/20 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-3 shadow-sm">
        <span className="text-xl">🌱</span>
        <div>
          <span className="font-bold">Your Voice Matters!</span> We inspect all reports to optimize local cocoon markets and cocoon batch tracking algorithms.
        </div>
      </div>

      {/* Stats Overview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Total Card */}
        <motion.div
          animate={floatAnim(0)}
          className="p-5 rounded-3xl bg-white/40 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-200/50 dark:border-zinc-800/80 shadow-md flex items-center justify-between"
        >
          <div>
            <span className="block text-[10px] text-slate-400 dark:text-zinc-500 font-black uppercase tracking-wider">
              {t('feedback.statsTotal', 'Total Received')}
            </span>
            <span className="text-3xl font-extrabold font-title text-emerald-600 dark:text-emerald-400">
              {totalReceived}
            </span>
          </div>
          <div className="p-2.5 bg-emerald-500/10 dark:bg-emerald-950/40 rounded-2xl border border-emerald-500/20">
            <BarChart3 className="h-5 w-5 text-emerald-500" />
          </div>
        </motion.div>

        {/* Pending Card */}
        <motion.div
          animate={floatAnim(0.1)}
          className="p-5 rounded-3xl bg-white/40 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-200/50 dark:border-zinc-800/80 shadow-md flex items-center justify-between"
        >
          <div>
            <span className="block text-[10px] text-slate-400 dark:text-zinc-500 font-black uppercase tracking-wider">
              {t('feedback.statsPendingCount', 'Pending Review')}
            </span>
            <span className="text-3xl font-extrabold font-title text-amber-500">
              {pendingCount}
            </span>
          </div>
          <div className="p-2.5 bg-amber-500/10 dark:bg-amber-950/40 rounded-2xl border border-amber-500/20">
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
        </motion.div>

        {/* Resolved Card */}
        <motion.div
          animate={floatAnim(0.2)}
          className="p-5 rounded-3xl bg-white/40 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-200/50 dark:border-zinc-800/80 shadow-md flex items-center justify-between"
        >
          <div>
            <span className="block text-[10px] text-slate-400 dark:text-zinc-500 font-black uppercase tracking-wider">
              {t('feedback.statsResolvedCount', 'Resolved')}
            </span>
            <span className="text-3xl font-extrabold font-title text-blue-500">
              {resolvedCount}
            </span>
          </div>
          <div className="p-2.5 bg-blue-500/10 dark:bg-blue-950/40 rounded-2xl border border-blue-500/20">
            <CheckCircle className="h-5 w-5 text-blue-500" />
          </div>
        </motion.div>
      </div>

      {/* Main Grid: Form Left, History Right */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

        {/* Left Side: Feedback Form */}
        <div className="lg:col-span-2">
          <motion.div
            animate={floatAnim(0.05)}
            className="glass-panel p-6 rounded-3xl space-y-6 sticky top-20"
          >
            <h2 className="font-title text-xl font-extrabold text-slate-800 dark:text-zinc-50 flex items-center gap-2 border-b border-slate-200/50 dark:border-zinc-800/60 pb-3">
              <MessageCircle className="h-5 w-5 text-emerald-500" />
              <span>{t('feedback.formCardTitle', 'Submit Your Feedback')}</span>
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4 text-sm">

              {/* Name Input */}
              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">
                  {t('feedback.name', 'Full Name')} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('feedback.phName', 'Enter your full name')}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Email Input */}
              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">
                  {t('feedback.email', 'Email Address')} *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('feedback.phEmail', 'Enter your email address')}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Feedback Type Selector */}
              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">
                  {t('feedback.type', 'Feedback Type')}
                </label>
                <select
                  value={feedbackType}
                  onChange={(e) => setFeedbackType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                >
                  <option value="typeBug">{t('feedback.typeBug', 'Bug Report')}</option>
                  <option value="typeFeature">{t('feedback.typeFeature', 'Feature Request')}</option>
                  <option value="typeGeneral">{t('feedback.typeGeneral', 'General Feedback')}</option>
                  <option value="typeData">{t('feedback.typeData', 'Data Issue')}</option>
                </select>
              </div>

              {/* Rating Selector */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-500 dark:text-zinc-400 block">
                  {t('feedback.rating', 'Rating (1-5 Stars)')}
                </label>
                {renderStars(rating, true, rating, setRating)}
              </div>

              {/* Detailed Comments */}
              <div className="space-y-1">
                <label className="font-bold text-slate-500 dark:text-zinc-400">
                  {t('feedback.detailed', 'Detailed Feedback')} *
                </label>
                <textarea
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t('feedback.phDetailed', 'Please describe your suggestions...')}
                  rows={4}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Image Upload Option */}
              <div className="space-y-2">
                <label className="font-bold text-slate-500 dark:text-zinc-400 block">
                  {t('feedback.imageUpload', 'Upload Screenshot (Optional)')}
                </label>

                {screenshot ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-slate-900">
                    <img src={screenshot} alt="Feedback Screenshot" className="w-full h-32 object-cover opacity-80" />
                    <button
                      type="button"
                      onClick={() => setScreenshot(null)}
                      className="absolute top-2 right-2 p-1.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition shadow-md"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200/80 dark:border-zinc-800/80 hover:border-emerald-500/60 dark:hover:border-emerald-400/60 rounded-2xl p-4 cursor-pointer group transition duration-300">
                    <UploadCloud className="h-8 w-8 text-slate-400 group-hover:text-emerald-500 transition duration-300" />
                    <span className="mt-2 text-xs text-slate-500 dark:text-zinc-400 group-hover:text-slate-800 dark:group-hover:text-zinc-200 transition">
                      Click to choose image file
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Toast message wrapper */}
              <AnimatePresence>
                {toastMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-bold rounded-xl text-center shadow-md flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>{toastMessage}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full py-3 bg-linear-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>{t('feedback.submit', 'Submit Feedback')}</span>
              </button>

            </form>
          </motion.div>
        </div>

        {/* Right Side: Feedback History Feed */}
        <div className="lg:col-span-3 space-y-6">
          <div className="glass-panel p-6 rounded-3xl space-y-6">
            <h2 className="font-title text-xl font-extrabold text-slate-800 dark:text-zinc-50 flex items-center gap-2 border-b border-slate-200/50 dark:border-zinc-800/60 pb-3">
              <Clock className="h-5 w-5 text-emerald-500" />
              <span>{t('feedback.statusSectionTitle', 'Feedback History & Status')}</span>
            </h2>

            {/* List entries */}
            <div className="space-y-4">
              {feedbacks.map((item, index) => {
                const badge = getStatusBadge(item.status);
                const BadgeIcon = badge.icon;
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-5 rounded-2xl border border-slate-200/60 dark:border-zinc-800/60 bg-white/20 dark:bg-zinc-950/20 hover:border-emerald-500/20 dark:hover:border-emerald-500/20 transition-all duration-300 shadow-sm"
                  >

                    {/* Header: Type and Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-bold uppercase text-[10px] tracking-wider rounded-lg border border-slate-200/30 dark:border-zinc-700/30">
                          {t(`feedback.${item.type}`, item.type.replace('type', ''))}
                        </span>

                        {/* Rating representation */}
                        {renderStars(item.rating)}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Date */}
                        <span className="text-xs text-slate-400 font-medium">
                          {item.date}
                        </span>
                        {/* Badge */}
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border rounded-lg text-xs font-bold uppercase tracking-wide ${badge.bg}`}>
                          <BadgeIcon className="h-3 w-3" />
                          {badge.label}
                        </span>
                      </div>
                    </div>

                    {/* Content Comment */}
                    <p className="text-sm text-slate-700 dark:text-zinc-300 mb-4 whitespace-pre-wrap font-medium">
                      {item.comment}
                    </p>

                    {/* Screenshot Preview in Feed if exists */}
                    {item.screenshot && (
                      <div className="mb-4 rounded-xl overflow-hidden border border-slate-200/50 dark:border-zinc-800 max-w-xs">
                        <a href={item.screenshot} target="_blank" rel="noreferrer" title="Click to view full screenshot">
                          <img src={item.screenshot} alt="Attached screenshot" className="max-h-24 w-full object-cover opacity-90 hover:opacity-100 transition cursor-zoom-in" />
                        </a>
                      </div>
                    )}

                    {/* Footer Info: User Submitted */}
                    <div className="text-xs text-slate-400 border-t border-slate-100 dark:border-zinc-900 pt-3 flex flex-wrap justify-between items-center gap-2">
                      <span className="font-semibold">
                        Submitted by: <span className="text-slate-600 dark:text-zinc-300">{item.name}</span> ({item.email})
                      </span>
                    </div>

                    {/* Admin Reply Section */}
                    {item.adminReply && (
                      <div className="mt-4 p-3.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-950/10 border border-emerald-500/10 dark:border-emerald-500/5 space-y-1">
                        <span className=" text-[10px] text-emerald-600 dark:text-emerald-400 font-black uppercase tracking-wider flex items-center gap-1">
                          🛡️ {t('feedback.adminNotes', 'Admin Action & Notes')}
                        </span>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 font-medium italic">
                          "{item.adminReply}"
                        </p>
                      </div>
                    )}

                    {/* In-Console Admin Controls (visible only if isAdminMode is true) */}
                    {isAdminMode && (
                      <div className="mt-4 p-4 rounded-xl border border-purple-500/20 bg-purple-500/5 space-y-3">
                        <span className="block text-xs font-black uppercase text-purple-600 dark:text-purple-400 tracking-wider">
                          🛠️ Admin Panel Actions
                        </span>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">Change Status:</span>
                          <button
                            onClick={() => handleUpdateStatus(item.id, 'statusPending')}
                            className={`px-2 py-1 text-xs font-bold rounded-lg border transition ${item.status === 'statusPending'
                              ? 'bg-amber-500 text-white border-amber-600'
                              : 'bg-transparent text-slate-400 border-slate-700 hover:text-slate-200'
                              }`}
                          >
                            Pending
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(item.id, 'statusReview')}
                            className={`px-2 py-1 text-xs font-bold rounded-lg border transition ${item.status === 'statusReview'
                              ? 'bg-blue-500 text-white border-blue-600'
                              : 'bg-transparent text-slate-400 border-slate-700 hover:text-slate-200'
                              }`}
                          >
                            In Review
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(item.id, 'statusResolved')}
                            className={`px-2 py-1 text-xs font-bold rounded-lg border transition ${item.status === 'statusResolved'
                              ? 'bg-emerald-500 text-white border-emerald-600'
                              : 'bg-transparent text-slate-400 border-slate-700 hover:text-slate-200'
                              }`}
                          >
                            Resolved
                          </button>
                        </div>

                        {/* Text input to respond */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-500 dark:text-zinc-400">Reply Notes / Action Remarks:</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={replies[item.id] !== undefined ? replies[item.id] : item.adminReply || ''}
                              placeholder="Write reply notes..."
                              onChange={(e) => setReplies({ ...replies, [item.id]: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleUpdateReply(item.id, e.target.value);
                                  e.target.blur();
                                }
                              }}
                              className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 text-slate-800 dark:text-zinc-100 outline-none"
                            />
                            <button
                              onClick={() => {
                                const replyText = replies[item.id] !== undefined ? replies[item.id] : item.adminReply || '';
                                handleUpdateReply(item.id, replyText);
                              }}
                              className="px-3 py-1.5 bg-purple-600 text-white font-bold rounded-lg text-xs hover:bg-purple-700 transition"
                            >
                              Save Reply
                            </button>
                          </div>
                          <span className="text-[10px] text-slate-400 dark:text-zinc-500 italic block">Press enter or click Save Reply to register response.</span>
                        </div>
                      </div>
                    )}

                  </motion.div>
                );
              })}

              {feedbacks.length === 0 && (
                <div className="py-12 text-center text-slate-400 font-bold text-sm">
                  No feedback entries recorded.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default FeedbackSystemPage;
