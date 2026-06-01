import type { Config } from "tailwindcss";

/**
 * Theme is driven by CSS variables (see globals.css) so the entire wallet can
 * be re-skinned for a bank partner by overriding a handful of tokens — the
 * white-label hook in the institutional pitch.
 */
const withAlpha = (v: string) => `rgb(var(${v}) / <alpha-value>)`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: withAlpha("--brand"),
          ink: withAlpha("--brand-ink"),
          soft: withAlpha("--brand-soft"),
        },
        bg: withAlpha("--bg"),
        surface: withAlpha("--surface"),
        elevated: withAlpha("--elevated"),
        ink: withAlpha("--ink"),
        muted: withAlpha("--muted"),
        faint: withAlpha("--faint"),
        line: withAlpha("--line"),
        positive: withAlpha("--positive"),
        warning: withAlpha("--warning"),
        danger: withAlpha("--danger"),
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        card: "0 1px 2px rgb(11 27 43 / 0.04), 0 8px 24px -12px rgb(11 27 43 / 0.12)",
        float: "0 12px 40px -12px rgb(11 27 43 / 0.28)",
        brand: "0 10px 30px -10px rgb(var(--brand) / 0.55)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "sheet-up": {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.92)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "draw-check": {
          to: { "stroke-dashoffset": "0" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        shake: {
          "0%,100%": { transform: "translateX(0)" },
          "20%,60%": { transform: "translateX(-8px)" },
          "40%,80%": { transform: "translateX(8px)" },
        },
        "confetti-pop": {
          "0%": { transform: "translate(0,0) scale(0)", opacity: "1" },
          "70%": { opacity: "1" },
          "100%": {
            transform: "translate(var(--cx,0), var(--cy,0)) scale(1)",
            opacity: "0",
          },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease both",
        "slide-up": "slide-up 0.45s cubic-bezier(0.22,1,0.36,1) both",
        "sheet-up": "sheet-up 0.35s cubic-bezier(0.22,1,0.36,1) both",
        "scale-in": "scale-in 0.35s cubic-bezier(0.22,1,0.36,1) both",
        "draw-check": "draw-check 0.5s 0.15s ease forwards",
        confetti: "confetti-pop 0.9s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
