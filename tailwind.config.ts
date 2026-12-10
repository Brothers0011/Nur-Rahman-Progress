import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          soft: "hsl(var(--primary-soft))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        golden: {
          DEFAULT: "hsl(var(--golden))",
          light: "hsl(var(--golden-light))",
          dark: "hsl(var(--golden-dark))",
          muted: "hsl(var(--golden-muted))",
        },
        language: "hsl(var(--language-indicator))",
        // رموز النظام الإلكتروني (قيمها في src/index.css لكل نمط)
        "surface-2": "hsl(var(--surface-2))",
        gold: "hsl(var(--gold))",
        tag: { DEFAULT: "hsl(var(--tag))", foreground: "hsl(var(--tag-foreground))" },
        success: { DEFAULT: "hsl(var(--success))", foreground: "hsl(var(--success-foreground))" },
        warning: { DEFAULT: "hsl(var(--warning))", foreground: "hsl(var(--warning-foreground))" },
        danger: { DEFAULT: "hsl(var(--danger))", foreground: "hsl(var(--danger-foreground))" },
        info: { DEFAULT: "hsl(var(--info))", foreground: "hsl(var(--info-foreground))" },
        whatsapp: { DEFAULT: "hsl(var(--whatsapp))", foreground: "hsl(var(--whatsapp-foreground))" },
        grade: {
          excellent: { DEFAULT: "hsl(var(--grade-excellent))", bg: "hsl(var(--grade-excellent-bg))" },
          vgood: { DEFAULT: "hsl(var(--grade-vgood))", bg: "hsl(var(--grade-vgood-bg))" },
          good: { DEFAULT: "hsl(var(--grade-good))", bg: "hsl(var(--grade-good-bg))" },
          pass: { DEFAULT: "hsl(var(--grade-pass))", bg: "hsl(var(--grade-pass-bg))" },
          redo: { DEFAULT: "hsl(var(--grade-redo))", bg: "hsl(var(--grade-redo-bg))" },
        },
        overlay: "hsl(var(--overlay))",
        "qr-bg": "hsl(var(--qr-bg))",
      },
      fontFamily: {
        amiri: ['IBM Plex Sans Arabic', 'serif'],
        playfair: ['IBM Plex Sans', 'IBM Plex Sans Arabic', 'serif'],
        ibm: ['IBM Plex Sans', 'IBM Plex Sans Arabic', 'sans-serif'],
        uthmani: ['UthmanicHafs', 'serif'],
        // عناوين بطابع الكراسة (النظام الإلكتروني)
        display: ['Noto Naskh Arabic', 'IBM Plex Sans Arabic', 'serif'],
      },
      fontSize: {
        display: ["1.75rem", { lineHeight: "2.25rem", fontWeight: "800" }],
        "display-lg": ["2.25rem", { lineHeight: "2.75rem", fontWeight: "800" }],
        h2: ["1.375rem", { lineHeight: "1.875rem", fontWeight: "800" }],
        h3: ["1.125rem", { lineHeight: "1.625rem", fontWeight: "700" }],
        "body-lg": ["1.0625rem", { lineHeight: "1.75rem", fontWeight: "500" }],
        body: ["0.9375rem", { lineHeight: "1.5rem" }],
        label: ["0.875rem", { lineHeight: "1.25rem", fontWeight: "600" }],
        meta: ["0.75rem", { lineHeight: "1.125rem", fontWeight: "500" }],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        control: "12px",
        card: "20px",
        panel: "28px",
        "panel-lg": "40px",
      },
      boxShadow: {
        e1: "var(--shadow-e1)",
        e2: "var(--shadow-e2)",
        e3: "var(--shadow-e3)",
        paper: "var(--shadow-paper)",
      },
      zIndex: { nav: "40", player: "45", dialog: "50", toast: "60" },
      minHeight: { touch: "44px" },
      minWidth: { touch: "44px" },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
