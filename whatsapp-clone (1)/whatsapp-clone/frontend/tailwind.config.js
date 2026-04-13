/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // WhatsApp-inspired palette
        primary: {
          DEFAULT: "#00a884",
          dark: "#008069",
          light: "#d9fdd3",
        },
        chat: {
          bg: "#efeae2",
          sidebar: "#111b21",
          sidebarHover: "#202c33",
          header: "#202c33",
          input: "#2a3942",
          outgoing: "#005c4b",
          incoming: "#202c33",
          border: "#2a3942",
        },
      },
      fontFamily: {
        sans: ["'Segoe UI'", "Helvetica Neue", "Arial", "sans-serif"],
      },
      animation: {
        "fade-in": "fadeIn 0.2s ease-in-out",
        "slide-up": "slideUp 0.2s ease-out",
        "pulse-dot": "pulseDot 1.4s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { transform: "translateY(8px)", opacity: 0 }, to: { transform: "translateY(0)", opacity: 1 } },
        pulseDot: {
          "0%, 80%, 100%": { transform: "scale(0)", opacity: 0.5 },
          "40%": { transform: "scale(1)", opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
