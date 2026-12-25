import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

const color = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;
const pair = (name: string) => ({ DEFAULT: color(name), foreground: color(`${name}-foreground`) });

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.tsx', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'BIZ UDPGothic',
          'Hiragino Sans',
          'Hiragino Kaku Gothic ProN',
          'Noto Sans JP',
          'system-ui',
          'sans-serif',
        ],
      },
      minHeight: ({ theme }) => theme('spacing'),
      minWidth: ({ theme }) => theme('spacing'),
      fontSize: {
        '2xs': ['0.6875rem', '1rem'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      colors: {
        background: color('background'),
        foreground: color('foreground'),
        card: pair('card'),
        popover: pair('popover'),
        primary: pair('primary'),
        secondary: pair('secondary'),
        muted: pair('muted'),
        accent: pair('accent'),
        destructive: pair('destructive'),
        border: color('border'),
        input: color('input'),
        ring: color('ring'),
        unsaved: color('unsaved'),
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
