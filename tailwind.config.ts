import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        cine: {
          950: "#080808", // Primary background
          900: "#121212", // Secondary background
          850: "#161616", // Elevated background
          800: "#1A1A1A", // Card background
          700: "#242424",
          600: "#303030", // Border
          border: "#303030",
          red: {
            DEFAULT: "#E50914",
            dark: "#B20710",
            hover: "#FF3030",
          },
          text: {
            primary: "#FFFFFF",
            secondary: "#B3B3B3",
          },
          accent: {
            red: "#E50914",
            darkred: "#B20710",
            hover: "#FF3030",
            purple: "#E50914",
            cyan: "#FF3030",
            blue: "#B20710",
            gold: "#f59e0b",
            rose: "#E50914",
          },
        },
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "cinema-glow": "radial-gradient(circle at 50% 0%, rgba(229, 9, 20, 0.25) 0%, rgba(178, 7, 16, 0.1) 50%, transparent 100%)",
        "card-gradient": "linear-gradient(180deg, rgba(26, 26, 26, 0.95) 0%, rgba(18, 18, 18, 0.98) 100%)",
      },
      boxShadow: {
        "glow-imdb": "0 0 25px -4px rgba(229, 9, 20, 0.6)",
        "glow-red": "0 0 25px -5px rgba(229, 9, 20, 0.6)",
        "glow-purple": "0 0 25px -5px rgba(229, 9, 20, 0.5)",
        "glow-cyan": "0 0 25px -5px rgba(255, 48, 48, 0.5)",
        "glow-gold": "0 0 25px -5px rgba(229, 9, 20, 0.5)",
        "card-glass": "0 8px 32px 0 rgba(0, 0, 0, 0.5)",
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "fade-in": "fadeIn 0.4s ease-out forwards",
        "slide-up": "slideUp 0.3s ease-out forwards",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;

