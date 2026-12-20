import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter Variable",
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        brand: {
          purple: "var(--brand-purple)",
          rose: "var(--brand-rose)",
          orange: "var(--brand-orange)",
          blue: "var(--brand-blue)",
          green: "var(--brand-green)",
          yellow: "var(--brand-yellow)",
          red: "var(--brand-red)",
          coral: "var(--brand-coral)",
          amber: "var(--brand-amber)",
          whatsapp: "var(--brand-whatsapp)",
        },
        // Alias compat (mêmes valeurs via variables)
        instagram: {
          bg: "var(--bg-page)",
          bgSecondary: "var(--bg-surface-alt)",
          text: "var(--text-primary)",
          textSecondary: "var(--text-muted)",
          border: "var(--border-default)",
          blue: "var(--brand-blue)",
          rose: "var(--brand-rose)",
          purple: "var(--brand-purple)",
          orange: "var(--brand-orange)",
          green: "var(--brand-green)",
          yellow: "var(--brand-yellow)",
          red: "var(--brand-red)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      backgroundImage: {
        "brand-gradient": "var(--gradient-brand)",
        "brand-soft": "var(--gradient-brand-soft)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fade-out": {
          "0%": { opacity: "1" },
          "100%": { opacity: "0" },
        },
        "slide-up": {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "slide-in-right": {
          "0%": { transform: "translateX(24px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        "fade-scale": {
          "0%": { transform: "scale(0.97)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "scale-in": {
          "0%": { transform: "scale(0.96)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "dialog-in": {
          "0%": { transform: "translate(-50%, -50%) scale(0.94)", opacity: "0" },
          "100%": { transform: "translate(-50%, -50%) scale(1)", opacity: "1" },
        },
        "dialog-out": {
          "0%": { transform: "translate(-50%, -50%) scale(1)", opacity: "1" },
          "100%": { transform: "translate(-50%, -50%) scale(0.96)", opacity: "0" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out both",
        "fade-out": "fade-out 0.2s ease-in both",
        "slide-up": "slide-up 0.35s ease-out both",
        "slide-in-right": "slide-in-right 0.42s ease-out both",
        "fade-scale": "fade-scale 0.42s ease-out both",
        "scale-in": "scale-in 0.2s ease-out",
        "dialog-in": "dialog-in 0.24s cubic-bezier(0.16, 1, 0.3, 1) both",
        "dialog-out": "dialog-out 0.18s ease-in both",
        shimmer: "shimmer 1.6s infinite",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
      },
    },
  },
  plugins: [],
} satisfies Config;
