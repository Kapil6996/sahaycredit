/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: { DEFAULT: '#1C1F26', elevated: '#242830' },
        bg: '#111318',
        accent: { teal: '#00BFA5', gold: '#F5A623' }
      },
      borderRadius: {
        card: '20px',
        inner: '16px',
        pill: '50px'
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif']
      }
    },
  },
  plugins: [],
}
