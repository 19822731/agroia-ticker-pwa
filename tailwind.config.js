/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        agro: {
          bg: "#0B0F19",
          card: "#111827",
          border: "#1F2937",
          primary: "#10B981", // Emerald Agro green
          primaryLight: "#34D399",
          accent: "#00A8FF", // Ticker blue
          accentMuted: "rgba(0, 168, 255, 0.15)",
          gold: "#F59E0B",
          danger: "#EF4444",
          text: "#F9FAFB",
          muted: "#9CA3AF",
        },
      },
    },
  },
  plugins: [],
}
