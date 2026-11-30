/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        /* SAVORA — Modern American Contemporary.
           Ivory stock, charcoal ink, botanical olive, burnt rust. */
        paper: {
          DEFAULT: "#F4EEE1",
          2: "#EAE1D0",
          3: "#DED3BD",
        },
        ink: {
          DEFAULT: "#191712",
          soft: "#23201A",
        },
        stone: {
          DEFAULT: "#4A463D",
          soft: "#6F685B",
        },
        olive: {
          DEFAULT: "#4B5A32",
          light: "#6B7D4B",
          deep: "#333F1D",
        },
        rust: {
          DEFAULT: "#AE512E",
          light: "#C86A44",
          deep: "#873C1E",
        },
        hair: "rgba(25,23,18,0.14)",

        /* Legacy names kept so shared primitives and the dashboard keep
           resolving: on the storefront `cream` is the paper, `ink` its ink. */
        cream: "#F4EEE1",
        sand: "#B6AC99",
        coal: "#23201A",
        line: "rgba(244,238,225,0.16)",
        gold: {
          DEFAULT: "#4B5A32",
          light: "#6B7D4B",
          deep: "#333F1D",
          ink: "#242D14",
        },

        amber: {
          50: "#F7F2E7",
          100: "#F4EEE1",
          200: "#E4DBC7",
          300: "#8FA06B",
          400: "#74874F",
          500: "#5C6E3D",
          600: "#4B5A32",
          700: "#3D4A28",
          800: "#2C361C",
          900: "#1E2513",
          950: "#12170B",
        },
        neutral: {
          50: "#F7F2E7",
          100: "#F4EEE1",
          200: "#E4DBC7",
          300: "#C7BBA4",
          400: "#9E9481",
          500: "#7C7466",
          600: "#615B50",
          700: "#484339",
          800: "#302C24",
          900: "#1E1B15",
          950: "#191712",
        },

        /* Semantic tokens for the conveyor + form primitives */
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        chart: {
          1: "hsl(var(--chart-1))",
          2: "hsl(var(--chart-2))",
          3: "hsl(var(--chart-3))",
          4: "hsl(var(--chart-4))",
          5: "hsl(var(--chart-5))",
        },

        savora: {
          gold: "#4B5A32",
          "gold-light": "#6B7D4B",
          "gold-dark": "#333F1D",
          cream: "#F4EEE1",
          dark: "#191712",
          charcoal: "#23201A",
          ink: "#14120D",
          smoke: "#23201A",
          olive: "#4B5A32",
          rust: "#AE512E",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
        serif: ["Fraunces", "Georgia", "serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "Consolas", "monospace"],
      },
      letterSpacing: {
        widest: "0.24em",
        editorial: "0.34em",
      },
      /* Editorial geometry: surfaces are squared to a hairline edge, never
         pill-softened. Only small controls keep a radius. */
      borderRadius: {
        none: "0",
        lg: "1px",
        xl: "1px",
        "2xl": "2px",
        "4xl": "2rem",
        "5xl": "2.75rem",
      },
      maxWidth: {
        "8xl": "90rem",
      },
      transitionTimingFunction: {
        silk: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "marquee-left": {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "slow-zoom": {
          from: { transform: "scale(1.02)" },
          to: { transform: "scale(1.1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s cubic-bezier(0.16, 1, 0.3, 1) both",
        "marquee-left": "marquee-left 44s linear infinite",
        shimmer: "shimmer 6s linear infinite",
        "slow-zoom": "slow-zoom 24s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [],
};
