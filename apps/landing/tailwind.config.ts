import type { Config } from "tailwindcss";
import { shadowspeakPreset } from "@shadowspeak/ui-tokens/tailwind";

export default {
  presets: [shadowspeakPreset],
  content: ["./src/**/*.{astro,ts,tsx,html}"],
  theme: {
    extend: {
      boxShadow: {
        ember: "0 0 0 1px rgba(255,138,31,.35), 0 10px 40px -10px rgba(255,138,31,.6)",
        glass: "inset 0 1px 0 0 rgba(255,255,255,.05), 0 20px 50px -20px rgba(0,0,0,.9)",
      },
      maxWidth: { page: "1200px" },
    },
  },
} satisfies Config;
