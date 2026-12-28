/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: '#2563EB',
        'brand-soft': '#EFF6FF',
        ink: '#0F172A',
        sub: '#64748B',
        faint: '#94A3B8',
        line: '#E2E8F0',
        'line-soft': '#EEF2F7',
        canvas: '#F5F7FA',
        success: '#16A34A',
        'success-soft': '#F0FDF4',
        warning: '#B45309',
        'warning-soft': '#FFFBEB',
        danger: '#DC2626',
        'danger-soft': '#FEF2F2',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04)',
        modal: '0 24px 64px rgba(15, 23, 42, 0.24)',
      },
    },
  },
  plugins: [],
};
