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
        emergency: '#D32F2F',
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
