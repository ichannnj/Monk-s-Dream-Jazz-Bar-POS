/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    screens: {
      xs: '320px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        ledger: {
          canvas: '#EFECE6',
          surface: '#F7F5F2',
          card: '#FFFFFF',
          border: '#E2DED6',
          'border-strong': '#D4CEC4',
          ink: '#1A1617',
          muted: '#706864',
          subtle: '#8C857E',
        },
        velvet: {
          DEFAULT: '#810021',
          strong: '#630019',
          subtle: '#F5EBEF',
        },
        status: {
          ready: '#1F7A4C',
          'ready-subtle': '#EBF5F0',
          prep: '#B86B12',
          'prep-subtle': '#FAF3E8',
          error: '#9F1239',
          'error-subtle': '#FBEBED',
        },
        admin: {
          canvas: '#EFECE6',
          surface: '#F7F5F2',
          'surface-muted': '#EFECE6',
          'surface-elevated': '#F7F5F2',
          border: '#E2DED6',
          'border-strong': '#D4CEC4',
          primary: '#810021',
          'primary-strong': '#630019',
          'primary-subtle': '#F5EBEF',
          brass: '#B88A44',
          'brass-subtle': '#FBF6EC',
          text: '#1A1617',
          'text-muted': '#706864',
          'text-subtle': '#8C857E',
          success: '#1F7A4C',
          'success-subtle': '#EBF5F0',
          warning: '#B86B12',
          'warning-subtle': '#FAF3E8',
          danger: '#9F1239',
          'danger-subtle': '#FBEBED',
          focus: '#810021',
        },
      },
      fontFamily: {
        brand: [
          '"Raconteur NF"',
          'RaconteurNF',
          'Fraunces',
          'Playfair Display',
          'Georgia',
          'serif',
        ],
        serif: [
          '"Raconteur NF"',
          'RaconteurNF',
          'Fraunces',
          'Playfair Display',
          'Georgia',
          'serif',
        ],
        sans: [
          'Plus Jakarta Sans',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      fontSize: {
        'pos-base': ['1rem', { lineHeight: '1.5rem', letterSpacing: '0em' }], // 16px (1rem)
        'pos-md': ['1.125rem', { lineHeight: '1.625rem', letterSpacing: '-0.01em' }], // 18px
        'pos-lg': ['1.25rem', { lineHeight: '1.75rem', letterSpacing: '-0.015em' }], // 20px
        'pos-xl': ['1.5rem', { lineHeight: '2rem', letterSpacing: '-0.02em' }], // 24px
        'pos-2xl': ['1.75rem', { lineHeight: '2.25rem', letterSpacing: '-0.025em' }], // 28px
        'pos-3xl': ['2.25rem', { lineHeight: '2.75rem', letterSpacing: '-0.03em' }], // 36px
        'brand-hero': ['3rem', { lineHeight: '3.25rem', letterSpacing: '0.01em' }], // 48px
        'brand-title': ['1.375rem', { lineHeight: '1.75rem', letterSpacing: '0.02em' }], // 22px
      },
      minHeight: {
        touch: '48px',
        'touch-md': '48px',
        'touch-lg': '56px',
      },
      minWidth: {
        touch: '48px',
        'touch-md': '48px',
        'touch-lg': '56px',
      },
    },
  },
  plugins: [],
};
