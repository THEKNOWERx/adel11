import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        console: {
          bg: '#080D1A',
          card: '#0E1726',
          border: '#1E293B',
          red: '#FF2A55',
          glow: 'rgba(255, 42, 85, 0.35)',
          cyan: '#00E5FF',
          emerald: '#10B981',
          amber: '#F59E0B',
          foreground: '#F8FAFC',
          muted: '#94A3B8',
        },
        emergency: '#FF2A55',
        medical: {
          DEFAULT: '#006699',
          dark: '#003B64',
          light: '#3385AD',
        },
      },
    },
  },
  plugins: [],
};

export default config;
