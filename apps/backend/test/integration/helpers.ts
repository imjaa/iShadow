import { createPrismaClient, type PrismaClient } from "@shadowspeak/db";
import request from "supertest";
import { createApp } from "../../src/app";
import { buildConfig, parseEnv } from "../../src/config";
import { createContext } from "../../src/context";
import { MemoryMailer } from "../../src/modules/mail/mailer";
import { MemoryStorage } from "../../src/modules/storage/memory.storage";
import { TEST_DATABASE_URL } from "./global-setup";

export const WEB = "http://localhost:5173";

let prisma: PrismaClient | null = null;
export function testPrisma() {
  prisma ??= createPrismaClient(TEST_DATABASE_URL);
  return prisma;
}

/** Empties every table (fast, keeps the schema). */
export async function resetDb() {
  const tables = ["recording", "favorite", "daily_streak", "scene_progress", "practice_session", "scene", "session", "account", "verification", '"rateLimit"', '"user"'];
  await testPrisma().$executeRawUnsafe(`TRUNCATE ${tables.join(", ")} CASCADE`);
}

/** A full app (real Postgres + Better Auth) with in-memory storage and mailer. */
export function makeApp(env: Record<string, string> = {}) {
  const config = buildConfig(
    parseEnv({
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      BETTER_AUTH_SECRET: "integration-test-secret-0123456789abcdef",
      BETTER_AUTH_URL: WEB,
      WEB_URL: WEB,
      S3_BUCKET: "test",
      S3_ACCESS_KEY_ID: "test",
      S3_SECRET_ACCESS_KEY: "test",
      FFMPEG_PATH: "/nonexistent/ffmpeg", // keep uploads as-is (no transcoding in tests)
      RATE_LIMIT_STORAGE: "memory",
      EMAIL_PASSWORD_AUTH: "true", // the tests sign up with email + password
      MAX_UPLOAD_MB: "5",
      ...env,
    }),
  );
  const mailer = new MemoryMailer();
  const storage = new MemoryStorage();
  const ctx = createContext(config, { prisma: testPrisma(), mailer, storage });
  return { app: createApp(ctx), ctx, mailer, storage };
}

/** A cookie-keeping client that sends the web Origin (Better Auth's CSRF check). */
export function client(app: ReturnType<typeof createApp>) {
  const agent = request.agent(app);
  const withOrigin = <T extends request.Test>(t: T) => t.set("Origin", WEB);
  return {
    get: (p: string) => withOrigin(agent.get(p)),
    post: (p: string, body?: object) => withOrigin(agent.post(p)).send(body ?? {}),
    put: (p: string, body?: object) => withOrigin(agent.put(p)).send(body ?? {}),
    patch: (p: string, body?: object) => withOrigin(agent.patch(p)).send(body ?? {}),
    delete: (p: string) => withOrigin(agent.delete(p)),
  };
}

export async function seedScene(slug = "test-scene") {
  return testPrisma().scene.create({
    data: {
      slug,
      title: "Test Scene",
      character: "Tester",
      show: "Tests",
      difficulty: "INTERMEDIATE",
      durationSec: 30,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      subtitlesKey: `scenes/${slug}/subtitles.vtt`,
      isPublished: true,
    },
  });
}

/** The verification link from the last email to `to`, as a path on the app. */
export function verifyPath(mailer: MemoryMailer, to: string) {
  const html = mailer.last(to)?.html ?? "";
  const url = /href="([^"]*verify-email[^"]*)"/.exec(html)?.[1]?.replaceAll("&amp;", "&");
  if (!url) throw new Error(`No verification email for ${to}`);
  return url.replace(WEB, "");
}
