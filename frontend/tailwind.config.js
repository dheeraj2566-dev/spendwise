/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#153e32",
        leaf: "#2d8a64",
        mint: "#e9f4ed",
        canvas: "#f6f8f6",
        ink: "#172620",
        muted: "#74817a",
      },
      boxShadow: {
        card: "0 2px 12px rgba(27, 55, 42, .045)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
