import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { PrismaClient, Recording, RecordingLayout, Scene } from "@shadowspeak/db";
import {
  type CreateRecordingResponse,
  type CreateRecordingSchema,
  type DownloadUrlResponse,
  RECORDING_TYPES,
  type RecordingDto,
} from "@shadowspeak/shared/api";
import type { z } from "zod";
import { HttpError, notFound } from "../../lib/http-error";
import type { ScenesService } from "../scenes/scenes.service";
import { keys, type Storage } from "../storage/storage";
import { InProcessQueue } from "./conversion-queue";
import { convertToMp4, isFfmpegAvailable } from "./ffmpeg";

const EXT: Record<string, string> = { "video/webm": "webm", "video/mp4": "mp4", "video/quicktime": "mov", "audio/webm": "webm", "audio/mp4": "m4a" };

/** "video/webm;codecs=vp9,opus" → "video/webm" */
export function baseMimeType(mime: string) {
  return mime.split(";")[0]!.trim().toLowerCase();
}

type RecordingWithScene = Recording & { scene: Scene | null };

export class RecordingsService {
  private readonly queue: InProcessQueue<string>;

  constructor(
    private readonly deps: {
      prisma: PrismaClient;
      storage: Storage;
      scenes: ScenesService;
      ffmpegPath: string;
      maxUploadBytes: number;
      concurrency: number;
    },
  ) {
    this.queue = new InProcessQueue((id) => this.process(id), deps.concurrency);
  }

  toDto(r: RecordingWithScene): RecordingDto {
    const scene = r.scene ? this.deps.scenes.toScene(r.scene) : null;
    return {
      id: r.id,
      sceneId: r.sceneId,
      scene: scene ? { slug: scene.slug, title: scene.title, character: scene.character, posterUrl: scene.posterUrl } : null,
      mimeType: r.mimeType,
      sizeBytes: r.sizeBytes,
      durationSec: r.durationSec,
      layout: r.layout.toLowerCase() as RecordingDto["layout"],
      status: r.status.toLowerCase() as RecordingDto["status"],
      visibility: r.visibility.toLowerCase() as RecordingDto["visibility"],
      hasMp4: !!r.mp4Key,
      error: r.error,
      createdAt: r.createdAt.toISOString(),
    };
  }

  /** Every lookup is scoped to the owner: other users' recordings are simply "not found". */
  private async own(userId: string, id: string): Promise<RecordingWithScene> {
    const r = await this.deps.prisma.recording.findFirst({ where: { id, userId }, include: { scene: true } });
    if (!r) throw notFound("Recording", "RECORDING_NOT_FOUND");
    return r;
  }

  async create(userId: string, input: z.output<typeof CreateRecordingSchema>): Promise<CreateRecordingResponse> {
    const mime = baseMimeType(input.mimeType);
    if (!(RECORDING_TYPES as readonly string[]).includes(mime)) {
      throw new HttpError(415, "UNSUPPORTED_MEDIA", `Unsupported recording type ${mime}`);
    }
    if (input.sizeBytes > this.deps.maxUploadBytes) {
      throw new HttpError(413, "TOO_LARGE", `Recordings can be at most ${Math.round(this.deps.maxUploadBytes / 1024 / 1024)} MB`);
    }
    await this.deps.scenes.requirePublished(input.sceneId);

    const r = await this.deps.prisma.recording.create({
      data: {
        userId,
        sceneId: input.sceneId,
        storageKey: "", // set below, once we know the id
        mimeType: mime,
        sizeBytes: input.sizeBytes,
        durationSec: input.durationSec,
        layout: input.layout.toUpperCase() as RecordingLayout,
      },
    });
    const storageKey = keys.recordingOriginal(userId, r.id, EXT[mime] ?? "bin");
    const saved = await this.deps.prisma.recording.update({ where: { id: r.id }, data: { storageKey }, include: { scene: true } });
    const upload = await this.deps.storage.createUpload({ key: storageKey, contentType: mime, maxBytes: this.deps.maxUploadBytes });
    return { recording: this.toDto(saved), upload };
  }

  /** The browser finished uploading: verify the object and queue the MP4 conversion. Also retries FAILED ones. */
  async complete(userId: string, id: string): Promise<RecordingDto> {
    const r = await this.own(userId, id);
    if (r.status === "PROCESSING" || r.status === "READY") return this.toDto(r);

    const info = await this.deps.storage.head(r.storageKey);
    if (!info) throw new HttpError(409, "UPLOAD_MISSING", "The file hasn't been uploaded yet");
    if (info.size > this.deps.maxUploadBytes) {
      await this.deps.storage.delete(r.storageKey);
      throw new HttpError(413, "TOO_LARGE", "The uploaded file is too large");
    }
    const updated = await this.deps.prisma.recording.update({
      where: { id },
      data: { status: "PROCESSING", sizeBytes: info.size, error: null },
      include: { scene: true },
    });
    this.queue.enqueue(id);
    return this.toDto(updated);
  }

  async list(userId: string): Promise<RecordingDto[]> {
    const rows = await this.deps.prisma.recording.findMany({ where: { userId }, include: { scene: true }, orderBy: { createdAt: "desc" } });
    return rows.map((r) => this.toDto(r));
  }

  async get(userId: string, id: string) {
    return this.toDto(await this.own(userId, id));
  }

  async downloadUrl(userId: string, id: string): Promise<DownloadUrlResponse> {
    const r = await this.own(userId, id);
    if (r.status !== "READY") throw new HttpError(409, "NOT_READY", "This recording is still processing");
    const key = r.mp4Key ?? r.storageKey;
    const ext = key.split(".").pop();
    const name = `shadowspeak-${r.scene?.slug ?? "duet"}-${r.createdAt.toISOString().slice(0, 10)}.${ext}`;
    return this.deps.storage.createDownloadUrl({ key, filename: name, expiresInSec: 5 * 60 });
  }

  async remove(userId: string, id: string) {
    const r = await this.own(userId, id);
    await this.deps.prisma.recording.delete({ where: { id } });
    await this.deps.storage.deletePrefix(`recordings/${userId}/${r.id}/`);
  }

  /** Startup recovery: jobs don't survive a restart. */
  async failInterrupted() {
    const { count } = await this.deps.prisma.recording.updateMany({
      where: { status: "PROCESSING" },
      data: { status: "FAILED", error: "Processing was interrupted by a server restart. Retry to process it again." },
    });
    return count;
  }

  onIdle() {
    return this.queue.onIdle();
  }

  /** Queue worker: original → MP4 (H.264/AAC) → READY. Without ffmpeg the original is kept as is. */
  private async process(id: string) {
    const { prisma, storage, ffmpegPath } = this.deps;
    const r = await prisma.recording.findUnique({ where: { id } });
    if (!r || r.status !== "PROCESSING") return;

    // Safari records MP4 already; audio-only takes don't need a video transcode.
    const needsConvert = r.mimeType === "video/webm" || r.mimeType === "video/quicktime";
    if (!needsConvert || !(await isFfmpegAvailable(ffmpegPath))) {
      if (needsConvert) console.warn(`[recordings] ffmpeg unavailable; ${id} stays ${r.mimeType}`);
      await prisma.recording.update({ where: { id }, data: { status: "READY", mp4Key: r.mimeType === "video/mp4" ? r.storageKey : null } });
      return;
    }

    const dir = await mkdtemp(path.join(os.tmpdir(), "shadowspeak-rec-"));
    try {
      const input = path.join(dir, "in");
      const output = path.join(dir, "out.mp4");
      await storage.download(r.storageKey, input);
      await convertToMp4({ ffmpegPath, input, output });
      const mp4Key = keys.recordingMp4(r.userId, r.id);
      await storage.upload(mp4Key, output, "video/mp4");
      await prisma.recording.update({ where: { id }, data: { status: "READY", mp4Key } });
    } catch (err) {
      const message = err instanceof Error ? err.message.slice(0, 500) : "Conversion failed";
      // The row may be gone if the user deleted it mid-conversion.
      await prisma.recording.updateMany({ where: { id }, data: { status: "FAILED", error: message } });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}
