/**
 * Feature flags. Flip to true to bring a feature back; its code stays in place.
 * - recording: the duet studio (Record button / R on the scene page, My recordings).
 *   While off, those entry points show a "coming soon" card instead.
 */
export const FEATURES = {
  recording: false,
} as const;
