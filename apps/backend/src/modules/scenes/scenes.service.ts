import type { Scene } from "@shadowspeak/shared";
import type { SceneRecord, SceneRepository } from "./scene.repository";

export class ScenesService {
  constructor(
    private readonly repo: SceneRepository,
    private readonly mediaBaseUrl: string,
  ) {}

  private toScene(r: SceneRecord): Scene {
    const media = (file: string) =>
      /^https?:\/\//.test(file)
        ? file
        : `${this.mediaBaseUrl}/${encodeURIComponent(r.slug)}/${file.split("/").map(encodeURIComponent).join("/")}`;
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      character: r.character,
      show: r.show,
      difficulty: r.difficulty,
      durationSec: r.durationSec,
      videoUrl: media(r.video),
      posterUrl: media(r.poster),
      subtitlesUrl: media(r.subtitles),
      tags: r.tags,
    };
  }

  async list(): Promise<Scene[]> {
    return (await this.repo.list()).map((r) => this.toScene(r));
  }

  async getBySlug(slug: string): Promise<Scene | null> {
    const r = await this.repo.findBySlug(slug);
    return r ? this.toScene(r) : null;
  }
}
