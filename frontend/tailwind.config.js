/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['IBM Plex Mono', 'monospace'],
        display: ['Bebas Neue', 'Arial Black', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      colors: {
        surface: {
          50: '#FFFDF8',
          100: '#F7F3EA',
          200: '#EDE8DC',
          300: '#E0DAC8',
          400: '#C8BFA8',
          500: '#7A6E5A',
          600: '#5C5040',
          700: '#3E3428',
          800: '#2B1F0E',
          850: '#231A0B',
          900: '#1A1108',
          950: '#EDE8DC',
        },
        accent: {
          violet: '#C84B1A',
          'violet-light': '#D4652A',
          emerald: '#2B7A4B',
          'emerald-light': '#3A9E60',
          amber: '#B8860B',
          'amber-light': '#D4A017',
          rose: '#C0392B',
          'rose-light': '#E74C3C',
          sky: '#D4652A',
          'sky-light': '#E07838',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'glass-gradient': 'linear-gradient(135deg, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0.3) 100%)',
      },
      boxShadow: {
        'glass': '0 2px 12px rgba(43, 31, 14, 0.06)',
        'glass-sm': '0 1px 6px rgba(43, 31, 14, 0.04)',
        'glow-violet': '0 0 16px rgba(200, 75, 26, 0.2)',
        'glow-emerald': '0 0 16px rgba(43, 122, 75, 0.2)',
        'glow-amber': '0 0 16px rgba(184, 134, 11, 0.2)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'fade-in-up': 'fadeInUp 0.5s ease-out',
        'slide-in-right': 'slideInRight 0.4s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(-16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
