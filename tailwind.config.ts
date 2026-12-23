import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#f4f6fa',
        ink: '#142340',
        forest: '#1754d1',
        sage: '#56709A',
        moss: '#eaf0fe',
        sand: '#EEF2F8',
        line: '#dfe5f0',
        muted: '#65718a',
        amber: '#9C6B13',
        danger: '#B24A46',
      },
      fontFamily: { sans: ['Arial', 'Helvetica', 'sans-serif'] },
      boxShadow: { soft: '0 12px 38px rgba(25, 50, 30, .055)' },
      borderRadius: { xl: '18px', '2xl': '24px' },
    },
  },
  plugins: [],
} satisfies Config;
