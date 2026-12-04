/** @type {import('tailwindcss').Config} */
module.exports = {
  mode: "jit",
  darkMode: "class",
  purge: ["./src/**/*.{js,ts,jsx,tsx}"],
  plugins: [],
  theme: {
    fontFamily: {
      sans: ['"Berkeley Mono"', "monospace"],
      mono: ['"Berkeley Mono"', "monospace"],
    },
    extend: {
      screens: {
        tiny: "240px",
        xs: "350px",
      },
      fontSize: {
        xxs: "0.625rem", // 10px
      },
      colors: {
        // semantic colors, flipped by the .dark class (see globals.css)
        page: "var(--page)",
        content: "var(--content)",
        surface: "var(--surface)",
        line: "var(--line)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        accent: "var(--accent)",
        header: {
          DEFAULT: "var(--header)",
          ink: "var(--header-ink)",
        },
        // palette lifted from the reference theme
        term: {
          red: "#ee8277",
          green: "#64b75d",
          yellow: "#c99c3f",
          blue: "#6ca4f9",
          purple: "#b58ef8",
          cyan: "#65c3cc",
          "red-bright": "#f2a59b",
          "green-bright": "#7ad071",
          "yellow-bright": "#dbb457",
          "blue-bright": "#89befa",
          "purple-bright": "#cca9fa",
          "cyan-bright": "#79d2da",
        },
      },
    },
  },
};
