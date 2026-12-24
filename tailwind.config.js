/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: '#2563EB',
        'brand-strong': '#1D4ED8',
        'brand-soft': '#EFF5FF',
        ink: '#172033',
        sub: '#64748B',
        faint: '#94A3B8',
        line: '#E5EAF1',
        'line-soft': '#EEF2F7',
        canvas: '#F5F7FA',
        success: '#16A34A',
        'success-soft': '#ECFDF3',
        warn: '#D97706',
        'warn-soft': '#FFF7ED',
        danger: '#DC2626',
        'danger-soft': '#FEF2F2',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        '2xs': ['11px', '16px'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 24, 40, 0.04)',
        pop: '0 8px 24px rgba(16, 24, 40, 0.12), 0 2px 6px rgba(16, 24, 40, 0.06)',
        modal: '0 24px 64px rgba(15, 23, 42, 0.22)',
      },
    },
  },
  plugins: [],
};
