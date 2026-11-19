import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import { ishadowPreset } from "@ishadow/ui-tokens/tailwind";

export default {
  presets: [ishadowPreset],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      maxWidth: { page: "1200px" },
      keyframes: {
        "ken-burns": {
          "0%": { transform: "scale(1.05) translate(0,0)" },
          "100%": { transform: "scale(1.15) translate(-1.5%,-1%)" },
        },
      },
      animation: { "ken-burns": "ken-burns 24s ease-in-out infinite alternate" },
    },
  },
  plugins: [animate],
} satisfies Config;
