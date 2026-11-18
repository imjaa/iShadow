/**
 * Seeds the database and storage (idempotent, safe to re-run):
 *  1. Creates the bucket and makes scenes/* and avatars/* publicly readable (recordings/* stay private).
 *  2. Uploads each scene's files from seed/scenes/<slug>/ to scenes/<slug>/ and upserts the Scene rows.
 *  3. Creates the admin user from SEED_ADMIN_* (or promotes an existing account to admin).
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketCorsCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { hashPassword } from "better-auth/crypto";
import { createPrismaClient, type Difficulty } from "./index";

const here = path.dirname(fileURLToPath(import.meta.url));
const seedDir = path.resolve(here, "..", "seed");

function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Missing env ${name} (see packages/db/.env.example)`);
  return v;
}

const prisma = createPrismaClient(env("DATABASE_URL"));
const bucket = env("S3_BUCKET", "shadowspeak");
const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT || undefined,
  region: env("S3_REGION", "us-east-1"),
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
  credentials: { accessKeyId: env("S3_ACCESS_KEY_ID"), secretAccessKey: env("S3_SECRET_ACCESS_KEY") },
});

const CONTENT_TYPES: Record<string, string> = {
  ".vtt": "text/vtt; charset=utf-8",
  ".srt": "application/x-subrip",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

async function ensureBucket() {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await s3.send(new CreateBucketCommand({ Bucket: bucket }));
    console.log(`  created bucket ${bucket}`);
  }
  // Not every provider supports these (R2 sets public access and CORS in its dashboard), so only warn.
  try {
    await s3.send(
      new PutBucketPolicyCommand({
        Bucket: bucket,
        Policy: JSON.stringify({
          Version: "2012-10-17",
          Statement: [{ Effect: "Allow", Principal: { AWS: ["*"] }, Action: ["s3:GetObject"], Resource: [`arn:aws:s3:::${bucket}/scenes/*`, `arn:aws:s3:::${bucket}/avatars/*`] }],
        }),
      }),
    );
  } catch (err) {
    console.warn(`  ! couldn't set the bucket policy (${(err as Error).name}). Make scenes/* publicly readable in your provider's dashboard.`);
  }
  // Browsers upload recordings straight to the bucket (presigned POST) and read scene media with CORS.
  // MinIO doesn't implement this call (it allows CORS by default), so NotImplemented is fine there.
  try {
    await s3.send(
      new PutBucketCorsCommand({
        Bucket: bucket,
        CORSConfiguration: {
          CORSRules: [{ AllowedOrigins: ["*"], AllowedMethods: ["GET", "HEAD", "POST", "PUT"], AllowedHeaders: ["*"], ExposeHeaders: ["ETag"], MaxAgeSeconds: 3600 }],
        },
      }),
    );
  } catch (err) {
    const name = (err as Error).name;
    if (name !== "NotImplemented") console.warn(`  ! couldn't set bucket CORS (${name}). Allow GET/POST from your web origin in your provider's dashboard.`);
  }
}

interface SeedScene {
  id: string;
  slug: string;
  title: string;
  character: string;
  show: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  durationSec: number;
  video: string;
  poster: string;
  subtitles: string;
  tags: string[];
}

const isUrl = (s: string) => /^https?:\/\//.test(s);

async function seedScenes() {
  const scenes = JSON.parse(await readFile(path.join(seedDir, "scenes.json"), "utf8")) as SeedScene[];
  for (const s of scenes) {
    const dir = path.join(seedDir, "scenes", s.slug);
    const files = await readdir(dir).catch(() => [] as string[]);
    for (const file of files) {
      const type = CONTENT_TYPES[path.extname(file).toLowerCase()];
      if (!type) continue; // README etc.
      await s3.send(new PutObjectCommand({ Bucket: bucket, Key: `scenes/${s.slug}/${file}`, Body: await readFile(path.join(dir, file)), ContentType: type }));
    }
    const media = (value: string) => (isUrl(value) ? { url: value, key: null } : { url: null, key: `scenes/${s.slug}/${value}` });
    const video = media(s.video);
    const poster = media(s.poster);
    const data = {
      title: s.title,
      character: s.character,
      show: s.show,
      difficulty: s.difficulty.toUpperCase() as Difficulty,
      durationSec: s.durationSec,
      videoUrl: video.url,
      videoKey: video.key,
      posterUrl: poster.url,
      posterKey: poster.key,
      subtitlesKey: `scenes/${s.slug}/${s.subtitles}`,
      tags: s.tags,
      isPublished: true,
    };
    await prisma.scene.upsert({ where: { slug: s.slug }, create: { id: s.id, slug: s.slug, ...data }, update: data });
    console.log(`  scene ${s.slug} (${files.length} file(s))`);
  }
}

async function seedAdmin() {
  const email = env("SEED_ADMIN_EMAIL").toLowerCase();
  const password = env("SEED_ADMIN_PASSWORD");
  if (password.length < 8) throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { role: "admin" } });
    console.log(`  admin ${email} (existing account, role ensured)`);
    return;
  }
  // Same shape Better Auth writes for email + password sign-up: a user row plus a "credential" account.
  const id = randomBytes(16).toString("hex");
  await prisma.user.create({
    data: {
      id,
      email,
      name: env("SEED_ADMIN_NAME", "Admin"),
      emailVerified: true,
      role: "admin",
      onboardingCompleted: true,
      accounts: { create: { id: randomBytes(16).toString("hex"), providerId: "credential", accountId: id, password: await hashPassword(password) } },
    },
  });
  console.log(`  admin ${email} (created)`);
}

async function main() {
  console.log("Seeding storage…");
  await ensureBucket();
  console.log("Seeding scenes…");
  await seedScenes();
  console.log("Seeding admin…");
  await seedAdmin();
  console.log("Done.");
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
