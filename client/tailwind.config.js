/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#12161C",       // near-black, main dark background
        surface: "#1B222B",   // slightly lighter dark surface
        paper: "#FFFFFF",     // pure white form background (was off-white, too close to input fields)
        muted: "#5B6472",     // secondary text on LIGHT backgrounds
        mutedDark: "#A6AEBB", // secondary text on DARK backgrounds
        line: "#D7DBE0",      // borders/dividers on light backgrounds
        signal: {
          DEFAULT: "#F5A623",
          dark: "#C6820F",
        },
        stock: {
          up: "#1FA97C",
          down: "#D9363E",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      keyframes: {
        ticker: {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-50%)" },
        },
      },
      animation: {
        ticker: "ticker 22s linear infinite",
      },
    },
  },
  plugins: [],
};