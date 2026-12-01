import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#276446',
          greenDark: '#17432e',
          blue: '#246772',
          blueDark: '#164950',
          purple: '#80658d',
          purpleDark: '#695174',
          gold: '#FFC800',
          goldDark: '#E5B400',
          red: '#FF4B4B',
          redDark: '#EA2B2B',
          orange: '#af6324',
        },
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
