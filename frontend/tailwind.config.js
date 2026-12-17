/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Manrope", "system-ui", "sans-serif"] },
      colors: {
        ink: "#14313B",
        page: "#F3F6F7",
        line: "#DDE4E7",
        income: "#1B8A6B",
        expense: "#C2410C",
        warn: "#B7791F",
      },
    },
  },
  plugins: [],
};
