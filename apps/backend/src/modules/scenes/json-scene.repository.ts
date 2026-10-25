import { readFile, stat } from "node:fs/promises";
import { z } from "zod";
import { type SceneRecord, SceneRecordSchema, type SceneRepository } from "./scene.repository";

/** Reads scenes from a JSON seed file. The file is re-read when it changes, so you can edit it live. */
export class JsonSceneRepository implements SceneRepository {
  private cache: { mtimeKey: string; scenes: SceneRecord[] } | null = null;

  constructor(private readonly file: string) {}

  private async load(): Promise<SceneRecord[]> {
    const s = await stat(this.file);
    const key = `${s.mtimeMs}:${s.size}`;
    if (this.cache?.mtimeKey === key) return this.cache.scenes;

    const raw: unknown = JSON.parse(await readFile(this.file, "utf8"));
    const result = z.array(SceneRecordSchema).safeParse(raw);
    if (!result.success) {
      throw new Error(`Invalid scene seed file ${this.file}:\n${z.prettifyError(result.error)}`);
    }
    const slugs = new Set<string>();
    for (const scene of result.data) {
      if (slugs.has(scene.slug)) throw new Error(`Duplicate scene slug "${scene.slug}" in ${this.file}`);
      slugs.add(scene.slug);
    }
    this.cache = { mtimeKey: key, scenes: result.data };
    return result.data;
  }

  async list(): Promise<SceneRecord[]> {
    return this.load();
  }

  async findBySlug(slug: string): Promise<SceneRecord | null> {
    return (await this.load()).find((s) => s.slug === slug) ?? null;
  }
}
