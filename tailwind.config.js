/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'poppins': ['Poppins', 'sans-serif'],
        // ADDED (design): DESIGN.md fonts, opt-in per page until the app-wide swap
        'plex': ['"IBM Plex Sans"', 'ui-sans-serif', 'sans-serif'],
        'plex-mono': ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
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
        // ADDED (design): DESIGN.md "Report card" tokens, alongside `primary`
        brand: { 50: '#F5F3FF', 600: '#6D28D9', 700: '#5B21B6' },
        ink: '#0F172A',
        'text-2': '#475569',
        'text-3': '#64748B',
        canvas: '#F1F5F9',
        rule: { DEFAULT: '#E2E8F0', strong: '#CBD5E1' },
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