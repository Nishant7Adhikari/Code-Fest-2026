/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        legal: {
          50: '#f4f6f8',
          100: '#e5e9ef',
          200: '#cbd4e1',
          300: '#a3b3cc',
          400: '#758eb3',
          500: '#526e99',
          600: '#3f547c',
          700: '#334464',
          800: '#1e293b',
          900: '#0f172a',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        }
      },
    },
  },
  plugins: [],
}
