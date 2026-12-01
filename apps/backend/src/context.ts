import type { Auth } from "@ishadow/auth/server";
import { getPrisma, type PrismaClient } from "@ishadow/db";
import type { AppConfig } from "./config";
import { buildAuth, sessionLoader } from "./modules/auth/auth";
import { createGuards, type Guards } from "./modules/auth/guards";
import { type Mailer, ResendMailer, SmtpMailer } from "./modules/mail/mailer";
import { ProgressService } from "./modules/progress/progress.service";
import { RecordingsService } from "./modules/recordings/recordings.service";
import { ScenesService } from "./modules/scenes/scenes.service";
import { S3Storage } from "./modules/storage/s3.storage";
import type { Storage } from "./modules/storage/storage";

export interface AppContext {
  config: AppConfig;
  prisma: PrismaClient;
  storage: Storage;
  mailer: Mailer;
  auth: Auth;
  guards: Guards;
  scenes: ScenesService;
  progress: ProgressService;
  recordings: RecordingsService;
}

export function createMailer(config: AppConfig): Mailer {
  if (config.RESEND_API_KEY) return new ResendMailer(config.RESEND_API_KEY, config.MAIL_FROM);
  if (config.SMTP_HOST) {
    return new SmtpMailer(
      { host: config.SMTP_HOST, port: config.SMTP_PORT, secure: config.SMTP_SECURE, user: config.SMTP_USER, pass: config.SMTP_PASS },
      config.MAIL_FROM,
    );
  }
  console.warn("[mailer] Neither RESEND_API_KEY nor SMTP_HOST is set; outgoing emails are disabled.");
  return {
    async send(m) {
      console.warn(`[mailer] skipped sending "${m.subject}" to ${m.to} (no email provider configured)`);
    },
  };
}

/** Builds every service. Tests override infrastructure (prisma, storage, mailer). */
export function createContext(config: AppConfig, overrides: Partial<Pick<AppContext, "prisma" | "storage" | "mailer">> = {}): AppContext {
  const prisma = overrides.prisma ?? getPrisma(config.DATABASE_URL);
  const storage =
    overrides.storage ??
    new S3Storage({
      endpoint: config.S3_ENDPOINT,
      region: config.S3_REGION,
      bucket: config.S3_BUCKET,
      accessKeyId: config.S3_ACCESS_KEY_ID,
      secretAccessKey: config.S3_SECRET_ACCESS_KEY,
      forcePathStyle: config.S3_FORCE_PATH_STYLE,
      publicUrl: config.s3PublicUrl,
    });
  const mailer = overrides.mailer ?? createMailer(config);

  const scenes = new ScenesService(prisma, storage);
  const progress = new ProgressService(prisma, scenes);
  const recordings = new RecordingsService({
    prisma,
    storage,
    scenes,
    ffmpegPath: config.FFMPEG_PATH,
    maxUploadBytes: config.maxUploadBytes,
    concurrency: config.CONVERT_CONCURRENCY,
  });
  const auth = buildAuth({
    config,
    prisma,
    mailer,
    onGuestLinked: ({ guestUserId, userId }) => progress.mergeGuest(guestUserId, userId),
  });
  const guards = createGuards(sessionLoader(auth));

  return { config, prisma, storage, mailer, auth, guards, scenes, progress, recordings };
}
