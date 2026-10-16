/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#faf8f5',
        surface: '#ffffff',
        border: '#f3e8e6',
        accent: {
          DEFAULT: '#cb4b39',
          tint: '#fcedeb',
          dark: '#b33d2c',
        },
        primary: {
          charcoal: '#0f172a',
          hover: '#18181b',
        },
        secondary: {
          border: '#e4e4e7',
          text: '#18181b',
        },
        text: {
          primary: '#18181b',
          secondary: '#71717a',
          'secondary-strong': '#52525b',
        },
      },
      fontFamily: {
        sans: ['"Space Grotesk"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"Space Mono"', 'monospace'],
      },
      borderRadius: {
        card: '16px',
        btn: '12px',
      },
      boxShadow: {
        card: '0 2px 12px rgba(24, 24, 27, 0.035)',
        'card-hover': '0 6px 20px rgba(24, 24, 27, 0.06)',
      },
      letterSpacing: {
        badge: '0.12em',
      },
    },
  },
  plugins: [],
};
