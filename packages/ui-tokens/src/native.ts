import { colors, glass, motion, radii, spacing, typography, zIndex } from "./index";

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
    glassBorder: glass.border,
    glassFill: glass.fill,
    focus: colors.frost,
    record: colors.blood,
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
  zIndex,
  /** RN can't take CSS shadow strings; these approximate the web elevations. */
  shadows: {
    raised: { shadowColor: "#000", shadowOpacity: 0.6, shadowRadius: 20, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
    ember: { shadowColor: colors.ember[500], shadowOpacity: 0.45, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
    record: { shadowColor: colors.blood, shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  },
} as const;

export type NativeTheme = typeof nativeTheme;
export default nativeTheme;
