import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://localhost:8081")
    .transform((s) => s.split(",").map((o) => o.trim()).filter(Boolean)),
  PUBLIC_BASE_URL: z.string().url().optional(),
  FFMPEG_PATH: z.string().default("ffmpeg"),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(300),
  STORAGE_DIR: z.string().default(path.join(root, "storage")),
  SEED_FILE: z.string().default(path.join(root, "data", "scenes.json")),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment:", z.prettifyError(parsed.error));
  process.exit(1);
}

const env = parsed.data;

export const config = {
  ...env,
  publicBaseUrl: (env.PUBLIC_BASE_URL ?? `http://localhost:${env.PORT}`).replace(/\/$/, ""),
  scenesDir: path.join(env.STORAGE_DIR, "scenes"),
  /** Route prefix for scene media; also used to build absolute URLs. */
  mediaPrefix: "/media/scenes",
} as const;

export type AppConfig = typeof config;
