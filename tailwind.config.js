/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      colors: {
        // PA brand
        primary: {
          DEFAULT: "#1B3A2D",
          50:  "#F0F4F1",
          100: "#E6EFE9",
          500: "#1B3A2D",
          600: "#152E24",
          700: "#0F221B",
          foreground: "#FAFAFA",
        },
        accent: {
          DEFAULT: "#C46B2E",
          light: "#FFF2CC",
          foreground: "#FAFAFA",
        },
        // Functional
        success: "#2D7A4F",
        warning: "#C46B2E",
        danger:  "#B5403A",
        info:    "#2C5F7C",
        // Neutrals
        surface: "#FAFAFA",
        border:  "#E5E5E5",
        muted: {
          DEFAULT: "#737373",
          foreground: "#737373",
        },
        ink: "#1A1A1A",
        // shadcn semantic tokens
        background: "#FAFAFA",
        foreground: "#1A1A1A",
        card: { DEFAULT: "#FFFFFF", foreground: "#1A1A1A" },
        popover: { DEFAULT: "#FFFFFF", foreground: "#1A1A1A" },
        secondary: { DEFAULT: "#F0F4F1", foreground: "#1B3A2D" },
        destructive: { DEFAULT: "#B5403A", foreground: "#FAFAFA" },
        input: "#E5E5E5",
        ring: "#1B3A2D",
      },
      borderRadius: { lg: "0.5rem", md: "0.375rem", sm: "0.25rem" },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Inter Tight'", "Inter", "ui-sans-serif", "sans-serif"],
        mono: ["'Geist Mono'", "ui-monospace", "monospace"],
      },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up":   { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up":   "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
