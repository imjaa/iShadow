import { readFile, writeFile } from "node:fs/promises";
import type { ObjectInfo, Storage } from "./storage";

/** In-memory storage for tests. `put` simulates a finished browser upload. */
export class MemoryStorage implements Storage {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();

  put(key: string, body: Buffer | string, contentType: string) {
    this.objects.set(key, { body: Buffer.from(body), contentType });
  }

  async createUpload({ key, contentType, maxBytes }: Parameters<Storage["createUpload"]>[0]) {
    return { url: "memory://upload", fields: { key, "Content-Type": contentType }, key, maxBytes, expiresAt: new Date(Date.now() + 900_000).toISOString() };
  }

  async createDownloadUrl({ key }: Parameters<Storage["createDownloadUrl"]>[0]) {
    return { url: `memory://download/${key}`, expiresAt: new Date(Date.now() + 300_000).toISOString() };
  }

  publicUrl(key: string) {
    return `memory://public/${key}`;
  }

  async head(key: string): Promise<ObjectInfo | null> {
    const o = this.objects.get(key);
    return o ? { size: o.body.length, contentType: o.contentType } : null;
  }

  async download(key: string, toFile: string) {
    const o = this.objects.get(key);
    if (!o) throw new Error(`No object ${key}`);
    await writeFile(toFile, o.body);
  }

  async upload(key: string, fromFile: string, contentType: string) {
    this.objects.set(key, { body: await readFile(fromFile), contentType });
  }

  async delete(key: string) {
    this.objects.delete(key);
  }

  async deletePrefix(prefix: string) {
    let n = 0;
    for (const key of [...this.objects.keys()]) {
      if (key.startsWith(prefix)) {
        this.objects.delete(key);
        n++;
      }
    }
    return n;
  }
}
