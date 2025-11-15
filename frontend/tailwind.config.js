export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Playfair Display', 'serif'],
      },
      colors: {
        dream: {
          purple: '#8b5cf6',
          indigo: '#6366f1',
          violet: '#a855f7',
          pink: '#ec4899',
        }
      },
      animation: {
        'twinkle': 'twinkle 3s ease-in-out infinite',
        'float': 'float 20s ease-in-out infinite',
        'float-slow': 'float-slow 25s ease-in-out infinite',
        'shimmer': 'shimmer 3s linear infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
      },
      backdropBlur: {
        xs: '2px',
      }
    }
  },
  plugins: []
}
