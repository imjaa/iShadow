import { colors, radii, spacing, typography } from "./index";

const px = (n: number) => (n === 9999 ? "9999px" : `${n}px`);
const mapValues = <T extends Record<string, number>>(o: T) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, px(v)])) as Record<keyof T, string>;

/** Tailwind preset generated from the tokens. Use it as `presets: [shadowspeakPreset]`. */
export const shadowspeakPreset = {
  theme: {
    extend: {
      colors: {
        ...colors,
        // semantic aliases used by shadcn-style components
        background: colors.void,
        foreground: colors.steel[100],
        muted: { DEFAULT: colors.iron, foreground: colors.steel[400] },
        border: colors.rune,
        ring: colors.frost,
        primary: { DEFAULT: colors.ember[500], foreground: colors.void },
        destructive: { DEFAULT: colors.blood, foreground: colors.steel[50] },
      },
      spacing: mapValues(spacing),
      borderRadius: mapValues(radii),
      fontFamily: {
        display: [...typography.fontFamily.display],
        sans: [...typography.fontFamily.sans],
        mono: [...typography.fontFamily.mono],
      },
      fontSize: Object.fromEntries(
        Object.entries(typography.fontSize).map(([k, [size, lh]]) => [k, [px(size), px(lh)] as [string, string]]),
      ),
      letterSpacing: Object.fromEntries(
        Object.entries(typography.letterSpacing).map(([k, v]) => [k, `${v}em`]),
      ),
    },
  },
};

export default shadowspeakPreset;
