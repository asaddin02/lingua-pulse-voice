import type { Config } from 'tailwindcss';

// Fresh Pulse design tokens. Neutrals are emerald-tinted so every utility-styled
// screen shares the same surface, text and border colours in light and dark mode.
const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.2rem' }],
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['Instrument Serif', 'Georgia', 'serif'],
      },
      colors: {
        slate: {
          50: '#F5FAF7',
          100: '#EAF3EE',
          200: '#D9E7E0',
          300: '#BDD1C8',
          400: '#8CA59B',
          500: '#5F766D',
          600: '#476058',
          700: '#2A483F',
          800: '#1C352D',
          900: '#12241E',
          950: '#0B1915',
        },
        rose: {
          50: '#FFF3F0',
          100: '#FFE4DE',
          200: '#FFCBC2',
          300: '#FFA99C',
          400: '#FF8378',
          500: '#F0655A',
          600: '#D14A40',
          700: '#B03A31',
          800: '#8C2F28',
          900: '#6E2620',
        },
        brand: {
          green: '#0A8468',
          greenDark: '#066650',
          blue: '#0E7C86',
          blueDark: '#0A5F67',
          purple: '#3573AE',
          purpleDark: '#2A5C8C',
          gold: '#FFD166',
          goldDark: '#E0A92E',
          red: '#E5564B',
          redDark: '#C4423A',
          orange: '#D9732B',
          emerald: '#13B889',
          aqua: '#39C6CB',
          mint: '#DDF8EC',
          coral: '#FF8378',
          sky: '#66B8F5',
          ink: '#14302A',
        },
      },
      backgroundImage: {
        pulse: 'linear-gradient(135deg, #13B889 0%, #2CC3B4 55%, #39C6CB 100%)',
        'pulse-deep': 'linear-gradient(140deg, #087A62 0%, #13B889 100%)',
        'pulse-mint': 'linear-gradient(135deg, #DDF8EC 0%, #D6F4F5 100%)',
        'pulse-coral': 'linear-gradient(135deg, #FFE3D3 0%, #FF8378 100%)',
        'pulse-sun': 'linear-gradient(135deg, #FFF6D9 0%, #FFE39A 100%)',
      },
      keyframes: {
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', opacity: '0.8' },
          '70%': { transform: 'scale(1.15)', opacity: '0' },
          '100%': { transform: 'scale(0.95)', opacity: '0' },
        },
        'float-bob': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-5px)' },
        },
      },
      animation: {
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float-bob': 'float-bob 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
