import { z } from "zod";

/**
 * Storage-level scene record. Media are stored as file names relative to
 * `storage/scenes/<slug>/`; the service turns them into public URLs.
 */
export const SceneRecordSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/, "slug must be kebab-case"),
  title: z.string().min(1),
  character: z.string().min(1),
  show: z.string().min(1),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  durationSec: z.number().positive(),
  video: z.string().min(1),
  poster: z.string().min(1),
  subtitles: z.string().min(1),
  tags: z.array(z.string()).default([]),
});

export type SceneRecord = z.infer<typeof SceneRecordSchema>;

/**
 * Persistence boundary for scenes. The MVP uses a JSON file; a Prisma/Postgres
 * implementation only needs to satisfy this interface.
 */
export interface SceneRepository {
  list(): Promise<SceneRecord[]>;
  findBySlug(slug: string): Promise<SceneRecord | null>;
}
