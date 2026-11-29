/**
 * Request/response contracts shared by the backend (validation) and the clients (types + forms).
 * Clients import these types, never Prisma models.
 */
import { z } from "zod";

// ───────────────────────────── common ─────────────────────────────

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export const ENGLISH_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const EnglishLevelSchema = z.enum(ENGLISH_LEVELS);
export type EnglishLevel = z.infer<typeof EnglishLevelSchema>;

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
export const DifficultySchema = z.enum(DIFFICULTIES);

export const IdParamSchema = z.object({ id: z.string().min(1).max(64) });
export const SceneIdParamSchema = z.object({ sceneId: z.string().min(1).max(64) });

// ───────────────────────────── me / profile ─────────────────────────────

export const UsernameSchema = z
  .string()
  .trim()
  .min(3, "At least 3 characters")
  .max(24, "At most 24 characters")
  .regex(/^[a-z0-9_]+$/i, "Letters, numbers and underscores only")
  .transform((s) => s.toLowerCase());

export const PasswordSchema = z.string().min(8, "At least 8 characters").max(128, "At most 128 characters");

export interface MeDto {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  image: string | null;
  nativeLanguage: string | null;
  englishLevel: EnglishLevel | null;
  role: "user" | "admin";
  onboardingCompleted: boolean;
  isAnonymous: boolean;
  createdAt: string;
}

export const UpdateMeSchema = z
  .object({
    username: UsernameSchema,
    displayName: z.string().trim().min(1).max(50),
    nativeLanguage: z.string().trim().min(2).max(40),
    englishLevel: EnglishLevelSchema,
    avatarUrl: z.url().max(500).nullable(),
  })
  .partial()
  .strict();
export type UpdateMeInput = z.input<typeof UpdateMeSchema>;

export const OnboardingSchema = z
  .object({
    username: UsernameSchema,
    displayName: z.string().trim().min(1).max(50).optional(),
    nativeLanguage: z.string().trim().min(2).max(40),
    englishLevel: EnglishLevelSchema,
  })
  .strict();
export type OnboardingInput = z.input<typeof OnboardingSchema>;

export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AvatarUploadSchema = z.object({ contentType: z.enum(AVATAR_TYPES) }).strict();

/** A browser upload straight to storage: POST multipart `fields` + the file (as field "file", last) to `url`. */
export interface PresignedUpload {
  url: string;
  fields: Record<string, string>;
  /** Object key the file will be stored under. */
  key: string;
  maxBytes: number;
  expiresAt: string;
}

export interface AvatarUploadResponse {
  upload: PresignedUpload;
  /** Public URL the avatar will have; PATCH /me { avatarUrl } with it after the upload. */
  publicUrl: string;
}

// ───────────────────────────── scenes ─────────────────────────────

export const SCENE_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const CreateSceneSchema = z
  .object({
    slug: z.string().regex(SCENE_SLUG_RE, "kebab-case").max(80),
    title: z.string().trim().min(1).max(120),
    character: z.string().trim().min(1).max(80),
    show: z.string().trim().min(1).max(80),
    difficulty: DifficultySchema,
    durationSec: z.number().positive().max(60 * 60),
    videoUrl: z.url().nullable().optional(),
    videoKey: z.string().max(300).nullable().optional(),
    posterUrl: z.url().nullable().optional(),
    posterKey: z.string().max(300).nullable().optional(),
    subtitlesKey: z.string().max(300),
    tags: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
    isPublished: z.boolean().default(false),
  })
  .strict();
export type CreateSceneInput = z.input<typeof CreateSceneSchema>;
export const UpdateSceneSchema = CreateSceneSchema.partial().strict();
export type UpdateSceneInput = z.input<typeof UpdateSceneSchema>;

export const SCENE_MEDIA = {
  video: { types: ["video/mp4", "video/webm"], maxBytes: 500 * 1024 * 1024 },
  poster: { types: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"], maxBytes: 5 * 1024 * 1024 },
  subtitles: { types: ["text/vtt", "application/x-subrip"], maxBytes: 1024 * 1024 },
} as const;
export const SceneMediaUploadSchema = z
  .object({ kind: z.enum(["video", "poster", "subtitles"]), contentType: z.string().min(3).max(100) })
  .strict();
export type SceneMediaUploadInput = z.input<typeof SceneMediaUploadSchema>;

/** Admin view of a scene: the public Scene plus storage fields. */
export interface AdminSceneDto {
  id: string;
  slug: string;
  title: string;
  character: string;
  show: string;
  difficulty: (typeof DIFFICULTIES)[number];
  durationSec: number;
  videoUrl: string | null;
  videoKey: string | null;
  posterUrl: string | null;
  posterKey: string | null;
  subtitlesKey: string;
  tags: string[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

// ───────────────────────────── progress ─────────────────────────────

export const PracticeSessionSchema = z
  .object({
    sceneId: z.string().min(1).max(64),
    startedAt: z.iso.datetime(),
    durationSec: z.number().int().min(1).max(6 * 60 * 60),
    linesPracticed: z.number().int().min(0).max(10_000).default(0),
    loopsCount: z.number().int().min(0).max(10_000).default(0),
    playbackRate: z.number().min(0.25).max(2).default(1),
    /** Line indexes practiced in this session; merged into the scene's progress. */
    practicedLines: z.array(z.number().int().min(0).max(10_000)).max(2000).default([]),
    /** Client's UTC offset in minutes (Date.getTimezoneOffset()), so the streak follows the user's day. */
    tzOffsetMin: z.number().int().min(-14 * 60).max(14 * 60).default(0),
  })
  .strict();
export type PracticeSessionInput = z.input<typeof PracticeSessionSchema>;

export const UpdateProgressSchema = z
  .object({
    completedLines: z.array(z.number().int().min(0).max(10_000)).max(2000).optional(),
    bestStreak: z.number().int().min(0).max(100_000).optional(),
    /** Set when the user finishes the whole scene once. */
    completed: z.boolean().optional(),
  })
  .strict();
export type UpdateProgressInput = z.input<typeof UpdateProgressSchema>;

export interface SceneProgressDto {
  sceneId: string;
  completedLines: number[];
  bestStreak: number;
  timesCompleted: number;
  lastPracticedAt: string | null;
}

export interface StatsDto {
  currentStreak: number;
  longestStreak: number;
  totalMinutes: number;
  scenesCompleted: number;
  sessionsCount: number;
  /** Last 30 days, oldest first (YYYY-MM-DD → minutes). */
  days: { date: string; minutes: number }[];
  /** Every day with practice, oldest first (sparse). Powers the streak tracker grid. */
  activeDays?: { date: string; minutes: number }[];
}

// ───────────────────────────── suggestions ─────────────────────────────

/** "Got a scene in mind?": a free-text movie/TV scene request. */
export const CreateSuggestionSchema = z
  .object({ text: z.string().trim().min(3, "Tell us a bit more").max(200, "Keep it under 200 characters") })
  .strict();
export type CreateSuggestionInput = z.infer<typeof CreateSuggestionSchema>;

// ───────────────────────────── scene feedback ─────────────────────────────

export const FEEDBACK_RATINGS = ["rough", "good", "loved"] as const;
export type FeedbackRating = (typeof FEEDBACK_RATINGS)[number];
/** One-tap follow-up tags offered per rating ("good" has none). */
export const FEEDBACK_REASONS = {
  rough: ["too_fast", "muffled_audio", "hard_vocabulary"],
  good: [],
  loved: ["great_acting", "perfect_pace", "clear_accent"],
} as const satisfies Record<FeedbackRating, readonly string[]>;
export type FeedbackReason = (typeof FEEDBACK_REASONS)[FeedbackRating][number];

export const CreateSceneFeedbackSchema = z
  .object({
    rating: z.enum(FEEDBACK_RATINGS),
    reason: z.string().max(40).optional(),
  })
  .strict()
  .refine((v) => v.reason === undefined || (FEEDBACK_REASONS[v.rating] as readonly string[]).includes(v.reason), {
    message: "That reason doesn't go with this rating",
    path: ["reason"],
  });
export type CreateSceneFeedbackInput = z.infer<typeof CreateSceneFeedbackSchema>;

// ───────────────────────────── favorites ─────────────────────────────

export interface FavoriteDto {
  sceneId: string;
  createdAt: string;
}

// ───────────────────────────── recordings ─────────────────────────────

export const RECORDING_TYPES = ["video/webm", "video/mp4", "video/quicktime", "audio/webm", "audio/mp4"] as const;
export const RecordingLayoutSchema = z.enum(["split", "pip"]);

export const CreateRecordingSchema = z
  .object({
    sceneId: z.string().min(1).max(64),
    /** MediaRecorder mime type; codec parameters (";codecs=…") are allowed and stripped. */
    mimeType: z.string().min(3).max(100),
    sizeBytes: z.number().int().positive(),
    durationSec: z.number().positive().max(60 * 60),
    layout: RecordingLayoutSchema,
  })
  .strict();
export type CreateRecordingInput = z.input<typeof CreateRecordingSchema>;

export type RecordingStatus = "uploading" | "processing" | "ready" | "failed";

export interface RecordingDto {
  id: string;
  sceneId: string;
  scene: { slug: string; title: string; character: string; posterUrl: string } | null;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  layout: "split" | "pip";
  status: RecordingStatus;
  visibility: "private" | "unlisted";
  hasMp4: boolean;
  error: string | null;
  createdAt: string;
}

export interface CreateRecordingResponse {
  recording: RecordingDto;
  upload: PresignedUpload;
}

export interface DownloadUrlResponse {
  url: string;
  expiresAt: string;
}
