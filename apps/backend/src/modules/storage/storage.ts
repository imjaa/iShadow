import type { PresignedUpload } from "@shadowspeak/shared/api";

/** Max lifetime of any signed URL we hand out (security checklist: ≤ 15 minutes). */
export const MAX_SIGNED_URL_SECONDS = 15 * 60;

export interface ObjectInfo {
  size: number;
  contentType: string | undefined;
}

/**
 * Object storage boundary. Key layout:
 *   scenes/<slug>/…              public (scene media)
 *   avatars/<userId>/…           public
 *   recordings/<userId>/<id>/…   private, only via short-lived signed URLs
 */
export interface Storage {
  /** Browser upload straight to storage with size + type enforced by the signature. */
  createUpload(input: { key: string; contentType: string; maxBytes: number; expiresInSec?: number }): Promise<PresignedUpload>;
  /** Short-lived download URL for a private object. */
  createDownloadUrl(input: { key: string; filename?: string; expiresInSec?: number }): Promise<{ url: string; expiresAt: string }>;
  /** Public URL for objects under a public prefix (scenes/, avatars/). */
  publicUrl(key: string): string;
  head(key: string): Promise<ObjectInfo | null>;
  download(key: string, toFile: string): Promise<void>;
  upload(key: string, fromFile: string, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  /** Delete every object whose key starts with `prefix` (must end with "/"). */
  deletePrefix(prefix: string): Promise<number>;
}

export const keys = {
  recordingOriginal: (userId: string, id: string, ext: string) => `recordings/${userId}/${id}/original.${ext}`,
  recordingMp4: (userId: string, id: string) => `recordings/${userId}/${id}/duet.mp4`,
  userRecordings: (userId: string) => `recordings/${userId}/`,
  avatar: (userId: string, name: string) => `avatars/${userId}/${name}`,
  userAvatars: (userId: string) => `avatars/${userId}/`,
  sceneMedia: (slug: string, name: string) => `scenes/${slug}/${name}`,
  scene: (slug: string) => `scenes/${slug}/`,
};

export function clampExpiry(sec: number | undefined, fallback: number) {
  return Math.min(Math.max(sec ?? fallback, 30), MAX_SIGNED_URL_SECONDS);
}
