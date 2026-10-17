import { colors, motion, radii, spacing, typography } from "./index";

/**
 * React Native theme. RN wants unitless numbers and single font family names,
 * so we pick the first family and expand letterSpacing from em to px.
 */
export const nativeTheme = {
  colors: {
    ...colors,
    background: colors.void,
    text: colors.steel[100],
    textMuted: colors.steel[400],
    accent: colors.ember[500],
    border: colors.rune,
  },
  spacing,
  radii,
  fonts: {
    display: typography.fontFamily.display[0],
    sans: "Inter",
    mono: typography.fontFamily.mono[0],
  },
  fontSize: Object.fromEntries(
    Object.entries(typography.fontSize).map(([k, [size, lineHeight]]) => [k, { fontSize: size, lineHeight }]),
  ) as { [K in keyof typeof typography.fontSize]: { fontSize: number; lineHeight: number } },
  motion,
} as const;

export type NativeTheme = typeof nativeTheme;
export default nativeTheme;
