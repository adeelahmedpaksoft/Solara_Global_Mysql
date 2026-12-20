import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand navy, taken from the Solara Global logo (#0F2250)
        navy: {
          50: '#EEF2FB', 100: '#DCE4F5', 200: '#B9C7E8', 300: '#8FA3D3', 400: '#5A74B5',
          500: '#2F4C95', 600: '#1E3A78', 700: '#162C5E', 800: '#0F2250', 900: '#0A1738', 950: '#060E24',
        },
        // Brand gold, taken from the logo gradient
        gold: {
          50: '#FCF8EA', 100: '#F8EDC4', 200: '#F6E3A1', 300: '#EBCB7B', 400: '#E0BC64',
          500: '#D9B45B', 600: '#B98C34', 700: '#9A6F1C', 800: '#74530F',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      backgroundImage: {
        hero: 'linear-gradient(180deg, #0A1738 0%, #0F2250 55%, #1E3A78 130%)',
        'gold-gradient': 'linear-gradient(135deg, #F6E3A1 0%, #D9B45B 40%, #B98C34 100%)',
        'sky-fade': 'linear-gradient(180deg, #DCE7F8 0%, #F6F9FE 60%, #FFFFFF 100%)',
      },
      boxShadow: {
        gold: '0 10px 30px -10px rgba(185,140,52,.55)',
        card: '0 10px 40px -18px rgba(15,34,80,.25)',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        fadeUp: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: { float: 'float 7s ease-in-out infinite', 'fade-up': 'fadeUp .7s ease both' },
    },
  },
  plugins: [],
};
export default config;
