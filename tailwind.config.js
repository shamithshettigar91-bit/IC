/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: { xs: '400px' },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
      colors: {
        navy: { 50: '#eef3ff', 100: '#d9e3ff', 200: '#b7c8f5', 300: '#8aa5ea', 600: '#2847b8', 700: '#1e3a96', 800: '#172e78', 900: '#0f1f52' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,31,82,0.04), 0 4px 16px -4px rgba(15,31,82,0.08)',
        'card-hover': '0 2px 4px rgba(15,31,82,0.05), 0 12px 32px -8px rgba(15,31,82,0.18)',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0, transform: 'translateY(4px)' }, to: { opacity: 1, transform: 'none' } },
        'slide-up': { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'none' } },
        'pop-in': { '0%': { opacity: 0, transform: 'scale(.9)' }, '100%': { opacity: 1, transform: 'scale(1)' } },
      },
      animation: { 'fade-in': 'fade-in .3s ease-out both', 'slide-up': 'slide-up .35s ease-out both', 'pop-in': 'pop-in .25s ease-out both' },
    },
  },
  plugins: [],
};
