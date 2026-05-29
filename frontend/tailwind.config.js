/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        title: ['Outfit', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      colors: {
        farmer: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        buyer: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
        }
      },
      animation: {
        'drift-slow': 'drift 8s ease-in-out infinite',
        'drift-medium': 'drift 5s ease-in-out infinite',
        'drift-fast': 'drift 3s ease-in-out infinite',
        'float-bubble': 'floatUp 12s linear infinite',
        'pulse-glow': 'pulseGlow 2.5s ease-in-out infinite',
        'pulse-glow-buyer': 'pulseGlowBuyer 2.5s ease-in-out infinite',
      },
      keyframes: {
        drift: {
          '0%, 100%': { transform: 'translate(0px, 0px) rotate(0deg)' },
          '33%': { transform: 'translate(2px, -8px) rotate(0.5deg)' },
          '66%': { transform: 'translate(-2px, -4px) rotate(-0.5deg)' },
        },
        floatUp: {
          '0%': { transform: 'translateY(105vh) translateX(0px) scale(0.6)', opacity: '0' },
          '10%': { opacity: '0.4' },
          '90%': { opacity: '0.4' },
          '100%': { transform: 'translateY(-10vh) translateX(15px) scale(1.1)', opacity: '0' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 8px 1px rgba(16, 185, 129, 0.2)' },
          '50%': { boxShadow: '0 0 16px 4px rgba(16, 185, 129, 0.4)' },
        },
        pulseGlowBuyer: {
          '0%, 100%': { boxShadow: '0 0 8px 1px rgba(245, 158, 11, 0.2)' },
          '50%': { boxShadow: '0 0 16px 4px rgba(245, 158, 11, 0.4)' },
        }
      }
    },
  },
  plugins: [],
}
