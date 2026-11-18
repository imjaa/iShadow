import { describe, expect, it } from "vitest";
import { buildConfig, parseEnv } from "../../src/config";
import { InProcessQueue } from "../../src/modules/recordings/conversion-queue";
import { baseMimeType } from "../../src/modules/recordings/recordings.service";
import { clampExpiry, MAX_SIGNED_URL_SECONDS } from "../../src/modules/storage/storage";

describe("InProcessQueue", () => {
  it("respects concurrency and drains", async () => {
    let running = 0;
    let peak = 0;
    const done: number[] = [];
    const q = new InProcessQueue<number>(async (n) => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 10));
      done.push(n);
      running--;
    }, 2);
    for (let i = 0; i < 6; i++) q.enqueue(i);
    await q.onIdle();
    expect(done.sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(peak).toBe(2);
  });

  it("keeps going after a failing job", async () => {
    const done: number[] = [];
    const q = new InProcessQueue<number>(async (n) => {
      if (n === 1) throw new Error("boom");
      done.push(n);
    });
    const origError = console.error;
    console.error = () => {};
    [0, 1, 2].forEach((n) => q.enqueue(n));
    await q.onIdle();
    console.error = origError;
    expect(done).toEqual([0, 2]);
  });
});

describe("recording helpers", () => {
  it("strips codec parameters from MediaRecorder types", () => {
    expect(baseMimeType("video/webm;codecs=vp9,opus")).toBe("video/webm");
    expect(baseMimeType("Video/MP4")).toBe("video/mp4");
  });

  it("signed URLs never live longer than 15 minutes", () => {
    expect(MAX_SIGNED_URL_SECONDS).toBe(900);
    expect(clampExpiry(3600, 300)).toBe(900);
    expect(clampExpiry(undefined, 300)).toBe(300);
    expect(clampExpiry(1, 300)).toBe(30);
  });
});

const baseEnv = {
  DATABASE_URL: "postgresql://u:p@localhost:5432/db",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:5173",
  WEB_URL: "http://localhost:5173",
  S3_BUCKET: "b",
  S3_ACCESS_KEY_ID: "k",
  S3_SECRET_ACCESS_KEY: "s",
};

describe("env validation (fail fast)", () => {
  it("accepts a minimal dev env and fills defaults", () => {
    const c = buildConfig(parseEnv(baseEnv));
    expect(c.PORT).toBe(4000);
    expect(c.SMTP_HOST).toBe("localhost"); // Mailpit
    expect(c.google).toBeUndefined();
  });

  it("treats blank values as unset", () => {
    expect(() => parseEnv({ ...baseEnv, S3_PUBLIC_URL: "", GOOGLE_CLIENT_ID: " " })).not.toThrow();
  });

  it("rejects a short secret and a missing database URL", () => {
    expect(() => parseEnv({ ...baseEnv, BETTER_AUTH_SECRET: "short" })).toThrow(/BETTER_AUTH_SECRET/);
    const { DATABASE_URL: _drop, ...noDb } = baseEnv;
    expect(() => parseEnv(noDb)).toThrow(/DATABASE_URL/);
  });

  it("requires both Google credentials or neither", () => {
    expect(() => parseEnv({ ...baseEnv, GOOGLE_CLIENT_ID: "id" })).toThrow(/GOOGLE/);
  });

  it("production needs https URLs and an email provider", () => {
    expect(() => parseEnv({ ...baseEnv, NODE_ENV: "production" })).toThrow(/https|RESEND_API_KEY/);
    expect(() =>
      parseEnv({ ...baseEnv, NODE_ENV: "production", BETTER_AUTH_URL: "https://x.app", WEB_URL: "https://x.app", RESEND_API_KEY: "re_123" }),
    ).not.toThrow();
  });

  it("derives the public storage URL from the endpoint", () => {
    const c = buildConfig(parseEnv({ ...baseEnv, S3_ENDPOINT: "http://localhost:9000" }));
    expect(c.s3PublicUrl).toBe("http://localhost:9000/b");
  });
});
