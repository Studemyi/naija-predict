/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      keyframes: {
        "star-twinkle": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.5", transform: "scale(1.15)" }
        }
      },
      animation: {
        "star-twinkle": "star-twinkle 1.5s ease-in-out infinite",
        "star-twinkle-delayed": "star-twinkle 1.5s ease-in-out 0.5s infinite",
        "star-twinkle-delayed-2": "star-twinkle 1.5s ease-in-out 1s infinite"
      },
      colors: {
        primary: "var(--color-primary, #046313)",
        secondary: "#F5F5F5",
        "dashboard-bg": "#F8F9FB",
        "dashboard-sidebar": "#FFFFFF",
        "dashboard-border": "#E5E7EB",
        "dashboard-muted": "#6B7280",
        "dashboard-success": "#10B981",
        "dashboard-danger": "#EF4444"
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(0,0,0,0.05)",
        soft: "0 18px 45px rgba(15,23,42,0.08)",
        card: "0 22px 60px rgba(15,23,42,0.08)",
        cta: "0 16px 45px rgba(15,23,42,0.06)",
        "cta-primary": "0 4px 6px -2px rgba(4,99,19,0.08), 0 2px 4px -2px rgba(4,99,19,0.04)",
        "primary-glow": "0 4px 6px -2px rgba(4,99,19,0.12), 0 2px 4px -2px rgba(4,99,19,0.06)"
      }
    }
  },
  plugins: []
};

