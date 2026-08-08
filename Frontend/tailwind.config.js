/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Light palette
        bg: {
          primary:  "#F5F6FA",   // page background
          surface:  "#FFFFFF",   // cards, panels
          elevated: "#EEF0F6",   // subtle raised surface
          hover:    "#E8EBF4",   // hover state
        },
        border: { DEFAULT: "#DDE1EE" },
        memory: {
          core:    "#E53935",
          context: "#F59E0B",
          episode: "#3B82F6",
          ghost:   "#9CA3AF",
        },
        accent: {
          DEFAULT: "#6366F1",   // indigo
          light:   "#EEF2FF",
          hover:   "#4F46E5",   // used as bg-accent-hover / hover:bg-accent-hover
        },
        "accent-hover": "#4F46E5",
        text: {
          primary:   "#1E1F2E",
          secondary: "#6B7280",
          muted:     "#9CA3AF",
        },
        success: "#22C55E",
        warning: "#F59E0B",
        danger:  "#EF4444",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      fontSize: {
        // +4px across the board from Tailwind defaults
        xs:   ["0.875rem",   { lineHeight: "1.375rem" }],  // 14px  (was 12px)
        sm:   ["1rem",       { lineHeight: "1.625rem" }],  // 16px  (was 14px)
        base: ["1.125rem",   { lineHeight: "1.75rem"  }],  // 18px  (was 16px)
        lg:   ["1.25rem",    { lineHeight: "1.875rem" }],  // 20px  (was 18px)
        xl:   ["1.375rem",   { lineHeight: "2rem"     }],  // 22px  (was 20px)
        "2xl":["1.625rem",   { lineHeight: "2.125rem" }],  // 26px  (was 24px)
        "3xl":["2rem",       { lineHeight: "2.5rem"   }],  // 32px  (was 30px)
        "4xl":["2.375rem",   { lineHeight: "2.75rem"  }],  // 38px  (was 36px)
        "5xl":["3.125rem",   { lineHeight: "1"        }],  // 50px  (was 48px)
        "6xl":["3.875rem",   { lineHeight: "1"        }],  // 62px  (was 60px)
      },
      boxShadow: {
        card:   "0 1px 4px 0 rgba(30,31,46,0.07), 0 0 0 1px rgba(30,31,46,0.05)",
        panel:  "0 2px 12px 0 rgba(30,31,46,0.09)",
        accent: "0 0 0 3px rgba(99,102,241,0.18)",
      },
    },
  },
  plugins: [],
};
