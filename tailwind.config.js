/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: 'rgb(var(--brand-rgb) / <alpha-value>)',
        'brand-dark': 'rgb(var(--brand-dark-rgb) / <alpha-value>)',
        primary: {
          DEFAULT: '#0ea5a0',
          light: 'rgba(14,165,160,0.08)',
          medium: 'rgba(14,165,160,0.1)',
          dark: '#0d7a8a',
          deep: '#2d6a7f',
        },
        background: 'var(--bg)',
        card: 'var(--card-bg)',
        inputbg: 'var(--input-bg)',
        textprimary: 'var(--text)',
        textlight: 'var(--text-light)',
        border: 'var(--border)',
      },
      borderRadius: {
        DEFAULT: 'var(--radius)',
      },
      boxShadow: {
        card: 'var(--shadow)',
        'card-lg': 'var(--shadow-lg)',
      },
    },
  },
  plugins: [],
};
