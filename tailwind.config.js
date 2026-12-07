const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { bg: v('bg'), panel: v('panel'), panel2: v('panel2'), line: v('line'), ink: v('ink'), mute: v('mute'), cyan: v('cyan'), teal: v('teal'), violet: v('violet'), good: v('good'), warn: v('warn'), bad: v('bad') },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], display: ['Unbounded', 'Inter', 'sans-serif'] },
      boxShadow: { glow: '0 0 0 1px rgb(var(--cyan) / .25), 0 8px 40px -8px rgb(var(--cyan) / .35)', card: '0 1px 0 0 rgb(255 255 255 / .04) inset, 0 20px 50px -20px rgb(0 0 0 / .5)' },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(10px)' }, '100%': { opacity: 1, transform: 'none' } },
        pop: { '0%': { transform: 'scale(.94)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
        shake: { '0%,100%': { transform: 'none' }, '25%': { transform: 'translateX(-6px)' }, '75%': { transform: 'translateX(6px)' } },
        slideIn: { '0%': { transform: 'translateX(24px)', opacity: 0 }, '100%': { transform: 'none', opacity: 1 } },
      },
      animation: { fadeUp: 'fadeUp .45s cubic-bezier(.2,.8,.2,1) both', pop: 'pop .3s cubic-bezier(.2,.8,.2,1) both', shake: 'shake .35s ease', slideIn: 'slideIn .35s cubic-bezier(.2,.8,.2,1) both' },
    },
  },
  plugins: [],
};
