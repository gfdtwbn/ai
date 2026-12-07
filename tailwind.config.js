/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', '"Source Serif 4"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        claude: {
          bg: '#FAF9F6',
          sidebar: '#F3F1EB',
          card: '#FFFFFF',
          hover: '#EAE7DE',
          border: '#E5E2D9',
          text: '#1F1E1B',
          muted: '#6B6860',
          accent: '#C96442',
          accentHover: '#B55534',
        },
      },
    },
  },
  plugins: [],
};
