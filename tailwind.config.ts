import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          porcelain: '#FFFFFF',
          terracotta: '#C05621',
          'burnt-orange': '#B7410E',
          charcoal: '#1E1E1E',
        },
        surface: {
          canvas: '#FFFFFF',
          warm: '#F6F6F6',
          elevated: '#FFFFFF',
          'accent-subtle': '#FBF1EC',
          dark: '#1E1E1E',
          'dark-elevated': '#2A2A2A',
        },
        border: {
          subtle: '#EAEAEA',
          DEFAULT: '#D9D9D9',
          strong: '#BDBDBD',
          accent: '#C05621',
        },
        ink: {
          primary: '#1E1E1E',
          secondary: '#555555',
          muted: '#767676',
          inverse: '#FFFFFF',
          accent: '#B7410E',
        },
        status: {
          success: '#2E6B47',
          'success-bg': '#ECF5EF',
          warning: '#9A5B13',
          'warning-bg': '#FDF4E7',
          error: '#A62C22',
          'error-bg': '#FCECEB',
          info: '#3B5B6D',
          'info-bg': '#EEF4F7',
        },
      },
      fontFamily: {
        display: ['var(--font-montserrat)', 'Montserrat', 'Avenir Next', 'sans-serif'],
        sans: ['var(--font-inter)', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      letterSpacing: {
        brand: '0.16em',
        overline: '0.20em',
        submark: '0.32em',
      },
      borderRadius: {
        xs: '2px',
        sm: '2px',
        md: '4px',
        lg: '6px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(30, 30, 30, 0.04)',
        md: '0 8px 24px rgba(30, 30, 30, 0.06)',
        lg: '0 20px 48px rgba(30, 30, 30, 0.10)',
        terracotta: '0 6px 18px rgba(192, 86, 33, 0.20)',
      },
      maxWidth: {
        container: '1360px',
      },
    },
  },
  plugins: [],
};

export default config;
