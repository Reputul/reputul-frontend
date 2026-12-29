import defaultTheme from 'tailwindcss/defaultTheme'

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // CHANGED (fonts): Inter is the app-wide default; h1-h6 get Poppins in src/index.css. Replaces Nunito.
        'sans': ['Inter', ...defaultTheme.fontFamily.sans],
        'poppins': ['Poppins', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#faf5ff',
          100: '#f3e8ff',
          200: '#e9d5ff',
          300: '#d8b4fe',
          400: '#c084fc',
          500: '#7d2ae8', // brand color
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
          950: '#2e1065',
        },
        // ADDED (design): design tokens, alongside `primary`
        // CHANGED (dashboard friendly style): warmer purple-gray neutrals from option A
        brand: { 50: '#F5F3FF', 600: '#6D28D9', 700: '#5B21B6' },
        ink: '#1F1B2E',
        'text-2': '#5B5670',
        'text-3': '#6B6580',
        canvas: '#F6F4FB',
        rule: { DEFAULT: '#EFECF6', strong: '#DCD8E6' },
        good: { DEFAULT: '#047857', bg: '#ECFDF5' },
        waiting: { DEFAULT: '#B45309', bg: '#FFFBEB' },
        bad: { DEFAULT: '#B91C1C', bg: '#FEF2F2' },
        star: '#D97706',
      },
      // ADDED (design): the one shadow DESIGN.md allows, for floating layers
      boxShadow: { float: '0 8px 24px rgb(15 23 42 / 0.12)' },
    },
  },
  plugins: [],
}