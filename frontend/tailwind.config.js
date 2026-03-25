/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:  ['Caveat', 'cursive'],
        hand:  ['Caveat', 'cursive'],
        write: ['Kalam',  'cursive'],
      },
      colors: {
        glass: {
          DEFAULT: 'rgba(255,255,255,0.07)',
          border: 'rgba(255,255,255,0.12)',
        },
      },
      backdropBlur: {
        xs: '4px',
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
      },
    },
  },
  plugins: [],
};
