/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#00d97e",
        "primary-hover": "#00f090",
      },
      borderRadius: {
        container: "0.75rem",
      },
      gap: {
        section: "2rem",
      },
    },
  },
  plugins: [],
};
