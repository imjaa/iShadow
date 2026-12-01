import "dotenv/config";
import { z } from "zod";

const bool = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");
const list = z
  .string()
  .optional()
  .transform((s) => (s ?? "").split(",").map((o) => o.trim()).filter(Boolean));

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),

    DATABASE_URL: z.string().startsWith("postgres", "must be a postgresql:// URL"),

    // Auth
    BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters (run `npx auth secret`)"),
    /** Public URL Better Auth is reached at. For the web this is the web origin (the /api proxy). */
    BETTER_AUTH_URL: z.url(),
    /** Web app origin: trusted origin, CORS, and links in emails. */
    WEB_URL: z.url(),
    TRUSTED_ORIGINS: list,
    /** Email + password sign-in/sign-up. Off (default) = "Continue with Google" only. */
    EMAIL_PASSWORD_AUTH: bool,
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    RATE_LIMIT_STORAGE: z.enum(["database", "memory"]).default("database"),
    RATE_LIMIT_ENABLED: bool,

    // Storage (S3 / MinIO / R2)
    S3_ENDPOINT: z.url().optional(),
    S3_REGION: z.string().default("us-east-1"),
    S3_BUCKET: z.string().min(1),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
    S3_FORCE_PATH_STYLE: bool,
    /** Public base URL for scenes/* and avatars/* objects (CDN / public bucket). Defaults to <endpoint>/<bucket>. */
    S3_PUBLIC_URL: z.url().optional(),

    // Email: Resend in production, SMTP (Mailpit) in development
    MAIL_FROM: z.string().default("iShadow <no-reply@ishadow.local>"),
    RESEND_API_KEY: z.string().optional(),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_SECURE: bool,

    // Recordings
    FFMPEG_PATH: z.string().default("ffmpeg"),
    MAX_UPLOAD_MB: z.coerce.number().positive().max(2048).default(300),
    CONVERT_CONCURRENCY: z.coerce.number().int().min(1).max(8).default(1),

    /** Extra CORS origins for clients that call the API directly (not through the web proxy). */
    CORS_ORIGINS: list,
  })
  .superRefine((env, ctx) => {
    if (!!env.GOOGLE_CLIENT_ID !== !!env.GOOGLE_CLIENT_SECRET) {
      ctx.addIssue({ code: "custom", path: ["GOOGLE_CLIENT_SECRET"], message: "set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither" });
    }
    if (env.NODE_ENV === "production") {
      for (const key of ["BETTER_AUTH_URL", "WEB_URL"] as const) {
        if (!env[key].startsWith("https://")) ctx.addIssue({ code: "custom", path: [key], message: "must be https in production" });
      }
    } else if (!env.RESEND_API_KEY && !env.SMTP_HOST) {
      env.SMTP_HOST = "localhost"; // Mailpit from docker-compose
    }
  });

export type Env = z.infer<typeof EnvSchema>;

/** Parse and validate the environment. Throws with a readable list of problems. */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  // `KEY=` in a .env file means "not set".
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined && v.trim() !== ""));
  if (cleaned.VERCEL) {
    const vercelHost = cleaned.VERCEL_PROJECT_PRODUCTION_URL ?? cleaned.VERCEL_URL;
    if (vercelHost) {
      const vercelUrl = `https://${vercelHost}`;
      cleaned.BETTER_AUTH_URL ??= vercelUrl;
      cleaned.WEB_URL ??= vercelUrl;
    }
  }
  const parsed = EnvSchema.safeParse(cleaned);
  if (!parsed.success) throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

export function buildConfig(env: Env) {
  const strip = (u: string) => u.replace(/\/$/, "");
  const s3PublicUrl = strip(env.S3_PUBLIC_URL ?? `${strip(env.S3_ENDPOINT ?? `https://${env.S3_BUCKET}.s3.${env.S3_REGION}.amazonaws.com`)}${env.S3_ENDPOINT ? `/${env.S3_BUCKET}` : ""}`);
  return {
    ...env,
    production: env.NODE_ENV === "production",
    webUrl: strip(env.WEB_URL),
    authUrl: strip(env.BETTER_AUTH_URL),
    s3PublicUrl,
    google: env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } : undefined,
    maxUploadBytes: Math.round(env.MAX_UPLOAD_MB * 1024 * 1024),
  } as const;
}

export type AppConfig = ReturnType<typeof buildConfig>;

/** Fail fast at startup: print the problems and exit. */
export function loadConfig(): AppConfig {
  try {
    return buildConfig(parseEnv());
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
