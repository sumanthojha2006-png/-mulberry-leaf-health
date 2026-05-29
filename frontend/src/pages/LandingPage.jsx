import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Leaf, UserCircle, ShoppingBag, ArrowRight } from 'lucide-react';
import { useAntiGravity } from '../context/AntiGravityContext';

const LandingPage = ({ onSelectRole }) => {
  const { t } = useTranslation();
  const { isAntiGravityActive } = useAntiGravity();

  // Floating physics based on Anti-Gravity Mode
  const driftAnimation = isAntiGravityActive
    ? {
        y: [-12, 12, -12],
        x: [-3, 3, -3],
        rotate: [-0.5, 0.5, -0.5],
        transition: { duration: 6, repeat: Infinity, ease: "easeInOut" }
      }
    : {
        y: [-4, 4, -4],
        transition: { duration: 8, repeat: Infinity, ease: "easeInOut" }
      };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-noise z-10 transition-colors duration-300">
      {/* Animated Glowing Ambient Blobs */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-emerald-400/20 dark:bg-emerald-600/10 rounded-full filter blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-400/20 dark:bg-teal-600/10 rounded-full filter blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />

      <motion.div 
        animate={driftAnimation}
        className="max-w-2xl w-full text-center space-y-8 glass-panel rounded-3xl p-8 sm:p-12 relative overflow-hidden"
      >
        {/* Glow boarder top */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400" />
        
        {/* Icon & Title */}
        <div className="flex flex-col items-center space-y-3">
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 360 }}
            transition={{ duration: 0.8 }}
            className="p-4 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 rounded-2xl cursor-pointer shadow-lg shadow-emerald-500/10"
          >
            <Leaf className="h-10 w-10" />
          </motion.div>
          
          <h1 className="font-title text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 dark:from-emerald-400 dark:to-teal-300">
            {t('global.title')}
          </h1>
          <p className="max-w-md mx-auto text-sm sm:text-base font-bold text-emerald-600/90 dark:text-emerald-400/90 tracking-wide font-title uppercase">
            {t('global.tagline')}
          </p>
        </div>

        <p className="text-slate-500 dark:text-zinc-400 max-w-lg mx-auto text-base">
          {t('landing.tagline')}
        </p>

        {/* Roles buttons grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-10">
          {/* Farmer Card */}
          <motion.div
            whileHover={{ y: isAntiGravityActive ? -18 : -6, scale: 1.02 }}
            onClick={() => onSelectRole('farmer')}
            className="group flex flex-col justify-between text-left p-6 rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100/50 dark:from-zinc-900/60 dark:to-zinc-900/20 border border-slate-200/60 dark:border-zinc-800/80 cursor-pointer shadow-md hover:shadow-xl transition-all duration-300 relative overflow-hidden"
          >
            {/* Glow border hover */}
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 to-teal-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            
            <div>
              <div className="p-3 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl w-fit mb-4">
                <UserCircle className="h-6 w-6" />
              </div>
              <h3 className="font-title text-xl font-extrabold text-slate-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                {t('landing.roleFarmer')}
              </h3>
              <p className="text-slate-500 dark:text-zinc-400 text-sm mt-2 leading-relaxed">
                {t('landing.roleFarmerDesc')}
              </p>
            </div>

            <div className="flex items-center text-emerald-600 dark:text-emerald-400 font-bold mt-6 text-sm">
              <span>Continue</span>
              <ArrowRight className="ml-1 h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.div>

          {/* Buyer Card */}
          <motion.div
            whileHover={{ y: isAntiGravityActive ? -18 : -6, scale: 1.02 }}
            onClick={() => onSelectRole('buyer')}
            className="group flex flex-col justify-between text-left p-6 rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100/50 dark:from-zinc-900/60 dark:to-zinc-900/20 border border-slate-200/60 dark:border-zinc-800/80 cursor-pointer shadow-md hover:shadow-xl transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/10 to-orange-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

            <div>
              <div className="p-3 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl w-fit mb-4">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h3 className="font-title text-xl font-extrabold text-slate-800 dark:text-zinc-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                {t('landing.roleBuyer')}
              </h3>
              <p className="text-slate-500 dark:text-zinc-400 text-sm mt-2 leading-relaxed">
                {t('landing.roleBuyerDesc')}
              </p>
            </div>

            <div className="flex items-center text-amber-600 dark:text-amber-400 font-bold mt-6 text-sm">
              <span>Browse Market</span>
              <ArrowRight className="ml-1 h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default LandingPage;
