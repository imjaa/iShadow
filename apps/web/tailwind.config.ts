import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import { shadowspeakPreset } from "@shadowspeak/ui-tokens/tailwind";

export default {
  presets: [shadowspeakPreset],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        ember: "0 0 0 1px rgba(255,138,31,.35), 0 8px 40px -8px rgba(255,138,31,.45)",
        glass: "inset 0 1px 0 0 rgba(255,255,255,.06), 0 10px 30px -10px rgba(0,0,0,.8)",
        // landing page: stronger glow / depth
        "ember-lg": "0 0 0 1px rgba(255,138,31,.35), 0 10px 40px -10px rgba(255,138,31,.6)",
        "glass-lg": "inset 0 1px 0 0 rgba(255,255,255,.05), 0 20px 50px -20px rgba(0,0,0,.9)",
      },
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
