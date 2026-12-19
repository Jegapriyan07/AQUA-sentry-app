import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          deep: 'var(--as-teal-deep)',
          brand: 'var(--as-teal-brand)',
          action: 'var(--as-teal-action)',
          mid: 'var(--as-teal-mid)',
        },
        aqua: {
          soft: 'var(--as-aqua-soft)',
          tint: 'var(--as-aqua-tint)',
          mist: 'var(--as-aqua-mist)',
        },
        healthy: {
          bg: 'var(--as-healthy-bg)',
          accent: 'var(--as-healthy-accent)',
          text: 'var(--as-healthy-text)',
        },
        watch: {
          bg: 'var(--as-watch-bg)',
          accent: 'var(--as-watch-accent)',
          text: 'var(--as-watch-text)',
        },
        risk: {
          bg: 'var(--as-risk-bg)',
          accent: 'var(--as-risk-accent)',
          text: 'var(--as-risk-text)',
        },
        canvas: 'var(--as-canvas)',
        paper: 'var(--as-paper)',
        surface: 'var(--as-surface)',
        ink: {
          DEFAULT: 'var(--as-ink)',
          muted: 'var(--as-ink-muted)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Telugu"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '22px',
        tile: '20px',
        phone: '44px',
      },
      boxShadow: {
        card: '0 6px 20px -4px rgba(11, 93, 91, 0.08), 0 2px 6px -1px rgba(11, 93, 91, 0.04)',
        pill: '0 8px 18px -4px rgba(3, 141, 147, 0.35)',
        phone: '0 28px 70px -15px rgba(11, 46, 52, 0.28), 0 0 0 1px rgba(11, 93, 91, 0.08)',
      },
    },
  },
  plugins: [],
} satisfies Config;
