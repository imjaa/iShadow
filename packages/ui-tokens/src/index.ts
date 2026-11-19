/**
 * Design tokens: the single source of truth for web (Tailwind) and mobile (RN).
 * Values are plain numbers/hex strings so each platform can convert them.
 * Dark, cinematic, Norse-inspired: near-black, cold steel greys, one ember accent.
 */

export const colors = {
  // Surfaces
  void: "#050608", // page background
  night: "#0B0D10", // panels
  iron: "#12151A", // raised surfaces
  slate: "#1B1F26", // inputs, hover
  rune: "#262B33", // borders

  // Cold steel greys (text + chrome)
  steel: {
    50: "#F2F5F8",
    100: "#E3E8EE",
    200: "#C7CFD8",
    300: "#A3ADBA",
    400: "#7D8896",
    500: "#5E6875",
    600: "#454D58",
    700: "#323841",
    800: "#22272E",
    900: "#15181D",
  },

  // The one accent: the active word
  ember: {
    300: "#FFC27A",
    400: "#FFA84A",
    500: "#FF8A1F",
    600: "#E86F0C",
    700: "#B85407",
  },

  // Semantic
  blood: "#E5484D", // recording / destructive: text, dots, glows (5.2:1 on void)
  crimson: "#C82E35", // filled REC / destructive surfaces under white text (4.9:1)
  frost: "#7CC4FA", // info / focus ring
  moss: "#4CC38A", // success
} as const;

/** Spacing scale in px (4-pt grid). */
export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
} as const;

/** Corner radii in px. */
export const radii = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  "2xl": 28,
  full: 9999,
} as const;

export const typography = {
  fontFamily: {
    /** Bold condensed display face for titles. */
    display: ["Bebas Neue", "Oswald", "Impact", "sans-serif"],
    /** Clean sans for subtitles + UI. */
    sans: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
    mono: ["JetBrains Mono", "ui-monospace", "monospace"],
  },
  /** [fontSize px, lineHeight px] */
  fontSize: {
    xs: [12, 16],
    sm: [14, 20],
    base: [16, 24],
    lg: [18, 28],
    xl: [22, 30],
    "2xl": [28, 36],
    "3xl": [36, 42],
    "4xl": [48, 52],
    "5xl": [64, 64],
    "6xl": [88, 84],
  },
  letterSpacing: {
    tight: -0.02,
    normal: 0,
    wide: 0.04,
    display: 0.02,
  },
} as const;

export const motion = {
  /** Durations in ms. Exits run ~30% faster than enters. */
  duration: { fast: 120, base: 220, slow: 420 },
  /** Cubic-bezier control points: `out` for entering, `inOut` for moving. */
  easing: { out: [0.16, 1, 0.3, 1], inOut: [0.65, 0, 0.35, 1] },
  /** Spring for layout indicators (segmented pill, nav underline). */
  spring: { stiffness: 500, damping: 38 },
} as const;

/** Translucent hairlines for glass surfaces (white at low alpha). */
export const glass = {
  border: "rgba(255,255,255,0.06)",
  borderHover: "rgba(255,255,255,0.10)",
  fill: "rgba(11,13,16,0.55)", // night @ 55%
} as const;

/**
 * Elevation. CSS box-shadow strings for web; `native` gives RN equivalents.
 * Glow shadows are reserved for the one primary action in a view.
 */
export const shadows = {
  glass: "inset 0 1px 0 0 rgba(255,255,255,.06), 0 10px 30px -10px rgba(0,0,0,.8)",
  "glass-lg": "inset 0 1px 0 0 rgba(255,255,255,.05), 0 20px 50px -20px rgba(0,0,0,.9)",
  raised: "0 18px 40px -12px rgba(0,0,0,.9)",
  ember: "0 0 0 1px rgba(255,138,31,.35), 0 8px 40px -8px rgba(255,138,31,.45)",
  "ember-lg": "0 0 0 1px rgba(255,138,31,.35), 0 10px 40px -10px rgba(255,138,31,.6)",
  record: "0 0 0 1px rgba(229,72,77,.4), 0 8px 32px -8px rgba(229,72,77,.6)",
} as const;

/** Stacking order. */
export const zIndex = {
  base: 0,
  dropdown: 40,
  header: 30,
  overlay: 50,
  dock: 70,
  toast: 80,
} as const;

export const tokens = { colors, spacing, radii, typography, motion, glass, shadows, zIndex } as const;
export type Tokens = typeof tokens;
export default tokens;
