import { randomBytes } from "node:crypto";
import type { Difficulty, Prisma, PrismaClient, Scene as SceneRow } from "@shadowspeak/db";
import type { Scene } from "@shadowspeak/shared";
import {
  type AdminSceneDto,
  type CreateSceneSchema,
  type PresignedUpload,
  SCENE_MEDIA,
  type SceneMediaUploadSchema,
  type UpdateSceneSchema,
} from "@shadowspeak/shared/api";
import type { z } from "zod";
import { HttpError, notFound } from "../../lib/http-error";
import { keys, type Storage } from "../storage/storage";

const toDifficulty = (d: Difficulty) => d.toLowerCase() as Scene["difficulty"];
const fromDifficulty = (d: Scene["difficulty"]) => d.toUpperCase() as Difficulty;

const EXT: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "text/vtt": "vtt",
  "application/x-subrip": "srt",
};

export class ScenesService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly storage: Storage,
  ) {}

  /** Public DTO: storage keys become URLs; an external URL (YouTube) wins over a key. */
  toScene(r: SceneRow): Scene {
    const url = (external: string | null, key: string | null) => external ?? (key ? this.storage.publicUrl(key) : "");
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      character: r.character,
      show: r.show,
      difficulty: toDifficulty(r.difficulty),
      durationSec: r.durationSec,
      videoUrl: url(r.videoUrl, r.videoKey),
      posterUrl: url(r.posterUrl, r.posterKey),
      subtitlesUrl: this.storage.publicUrl(r.subtitlesKey),
      tags: r.tags,
    };
  }

  toAdmin(r: SceneRow): AdminSceneDto {
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      character: r.character,
      show: r.show,
      difficulty: toDifficulty(r.difficulty),
      durationSec: r.durationSec,
      videoUrl: r.videoUrl,
      videoKey: r.videoKey,
      posterUrl: r.posterUrl,
      posterKey: r.posterKey,
      subtitlesKey: r.subtitlesKey,
      tags: r.tags,
      isPublished: r.isPublished,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  async listPublished(): Promise<Scene[]> {
    const rows = await this.prisma.scene.findMany({ where: { isPublished: true }, orderBy: { createdAt: "asc" } });
    return rows.map((r) => this.toScene(r));
  }

  async getPublishedBySlug(slug: string): Promise<Scene> {
    const r = await this.prisma.scene.findFirst({ where: { slug, isPublished: true } });
    if (!r) throw notFound(`Scene "${slug}"`, "SCENE_NOT_FOUND");
    return this.toScene(r);
  }

  /** For other modules: the scene must exist and be published. */
  async requirePublished(id: string): Promise<SceneRow> {
    const r = await this.prisma.scene.findFirst({ where: { id, isPublished: true } });
    if (!r) throw notFound("Scene", "SCENE_NOT_FOUND");
    return r;
  }

  // ─────────────── admin ───────────────

  async listAll(): Promise<AdminSceneDto[]> {
    const rows = await this.prisma.scene.findMany({ orderBy: { createdAt: "desc" } });
    return rows.map((r) => this.toAdmin(r));
  }

  private checkMedia(d: { videoUrl?: string | null; videoKey?: string | null }) {
    if (d.videoUrl === undefined && d.videoKey === undefined) return;
    if (!d.videoUrl && !d.videoKey) throw new HttpError(400, "VALIDATION_ERROR", "A scene needs a videoUrl or a videoKey");
  }

  private checkKeys(slug: string, d: { videoKey?: string | null; posterKey?: string | null; subtitlesKey?: string }) {
    for (const key of [d.videoKey, d.posterKey, d.subtitlesKey]) {
      if (key && !key.startsWith(keys.scene(slug))) {
        throw new HttpError(400, "VALIDATION_ERROR", `Media keys must be under ${keys.scene(slug)} (got ${key})`);
      }
    }
  }

  async create(input: z.output<typeof CreateSceneSchema>): Promise<AdminSceneDto> {
    this.checkMedia(input);
    if (!input.videoUrl && !input.videoKey) throw new HttpError(400, "VALIDATION_ERROR", "A scene needs a videoUrl or a videoKey");
    this.checkKeys(input.slug, input);
    const r = await this.prisma.scene.create({ data: { ...input, difficulty: fromDifficulty(input.difficulty) } });
    return this.toAdmin(r);
  }

  async update(id: string, input: z.output<typeof UpdateSceneSchema>): Promise<AdminSceneDto> {
    const current = await this.prisma.scene.findUnique({ where: { id } });
    if (!current) throw notFound("Scene", "SCENE_NOT_FOUND");
    if (input.slug && input.slug !== current.slug) {
      throw new HttpError(400, "SLUG_IMMUTABLE", "A scene's slug can't change (its media lives under scenes/<slug>/)");
    }
    this.checkKeys(current.slug, input);
    const merged = { videoUrl: input.videoUrl ?? current.videoUrl, videoKey: input.videoKey ?? current.videoKey };
    if (input.videoUrl === null) merged.videoUrl = null;
    if (input.videoKey === null) merged.videoKey = null;
    if (!merged.videoUrl && !merged.videoKey) throw new HttpError(400, "VALIDATION_ERROR", "A scene needs a videoUrl or a videoKey");

    const data: Prisma.SceneUpdateInput = { ...input, difficulty: input.difficulty ? fromDifficulty(input.difficulty) : undefined };
    const r = await this.prisma.scene.update({ where: { id }, data });
    return this.toAdmin(r);
  }

  async remove(id: string) {
    const r = await this.prisma.scene.findUnique({ where: { id } });
    if (!r) throw notFound("Scene", "SCENE_NOT_FOUND");
    await this.prisma.scene.delete({ where: { id } });
    await this.storage.deletePrefix(keys.scene(r.slug));
  }

  /** Presigned upload for a scene's video / poster / subtitles. PATCH the scene with the returned key afterwards. */
  async createMediaUpload(id: string, input: z.output<typeof SceneMediaUploadSchema>): Promise<PresignedUpload> {
    const scene = await this.prisma.scene.findUnique({ where: { id } });
    if (!scene) throw notFound("Scene", "SCENE_NOT_FOUND");
    const rule = SCENE_MEDIA[input.kind];
    if (!(rule.types as readonly string[]).includes(input.contentType)) {
      throw new HttpError(415, "UNSUPPORTED_MEDIA", `${input.kind} must be one of: ${rule.types.join(", ")}`);
    }
    const name = `${input.kind}-${randomBytes(4).toString("hex")}.${EXT[input.contentType] ?? "bin"}`;
    return this.storage.createUpload({ key: keys.sceneMedia(scene.slug, name), contentType: input.contentType, maxBytes: rule.maxBytes });
  }
}
