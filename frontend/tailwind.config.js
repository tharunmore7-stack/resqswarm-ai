/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#050a14",
          900: "#0a1120",
          850: "#0f182c",
          800: "#131f38",
          700: "#1d2d4e",
        },
      },
    },
  },
  plugins: [],
};
