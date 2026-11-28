import type { Scene } from "@ishadow/shared";
import type {
  AdminSceneDto,
  AvatarUploadResponse,
  CreateRecordingInput,
  CreateRecordingResponse,
  CreateSceneInput,
  DownloadUrlResponse,
  FavoriteDto,
  MeDto,
  OnboardingInput,
  PracticeSessionInput,
  PresignedUpload,
  RecordingDto,
  SceneMediaUploadInput,
  SceneProgressDto,
  StatsDto,
  UpdateMeInput,
  UpdateProgressInput,
  UpdateSceneInput,
  CreateSceneFeedbackInput,
} from "@ishadow/shared/api";

/**
 * API base. Empty = same origin: the web server proxies /api to the backend
 * (Vite in dev, a reverse proxy in production), so auth cookies are first-party.
 */
export const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      credentials: "include",
      ...rest,
      headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...rest.headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK", "Can't reach the server. Check your connection, or that the backend is running.");
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { code: string; message: string; details?: unknown } } | null;
    throw new ApiError(res.status, body?.error?.code ?? "HTTP_ERROR", body?.error?.message ?? res.statusText, body?.error?.details);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export interface Capabilities {
  convert: boolean;
  maxUploadMb: number;
}
export interface ClientConfig {
  googleEnabled: boolean;
  emailPasswordEnabled: boolean;
  maxUploadMb: number;
}

const enc = encodeURIComponent;

export const api = {
  config: () => request<ClientConfig>("/config"),

  // scenes
  listScenes: (signal?: AbortSignal) => request<Scene[]>("/scenes", { signal }),
  getScene: (slug: string, signal?: AbortSignal) => request<Scene>(`/scenes/${enc(slug)}`, { signal }),

  // me
  me: (signal?: AbortSignal) => request<MeDto>("/me", { signal }),
  updateMe: (input: UpdateMeInput) => request<MeDto>("/me", { method: "PATCH", json: input }),
  onboarding: (input: OnboardingInput) => request<MeDto>("/me/onboarding", { method: "POST", json: input }),
  avatarUpload: (contentType: string) => request<AvatarUploadResponse>("/me/avatar", { method: "POST", json: { contentType } }),
  deleteAccount: () => request<void>("/me", { method: "DELETE" }),
  stats: (signal?: AbortSignal) => request<StatsDto>(`/me/stats?tzOffsetMin=${new Date().getTimezoneOffset()}`, { signal }),

  // progress
  recordPractice: (input: PracticeSessionInput) =>
    request<{ id: string; progress: SceneProgressDto }>("/progress/sessions", { method: "POST", json: input, keepalive: true }),
  progress: (sceneId: string, signal?: AbortSignal) => request<SceneProgressDto>(`/progress/scenes/${enc(sceneId)}`, { signal }),
  listProgress: (signal?: AbortSignal) => request<SceneProgressDto[]>("/progress/scenes", { signal }),
  updateProgress: (sceneId: string, input: UpdateProgressInput) =>
    request<SceneProgressDto>(`/progress/scenes/${enc(sceneId)}`, { method: "PUT", json: input }),

  // favorites
  favorites: (signal?: AbortSignal) => request<FavoriteDto[]>("/favorites", { signal }),
  addFavorite: (sceneId: string) => request<FavoriteDto>(`/favorites/${enc(sceneId)}`, { method: "PUT" }),
  removeFavorite: (sceneId: string) => request<void>(`/favorites/${enc(sceneId)}`, { method: "DELETE" }),

  // scene feedback
  submitSceneFeedback: (sceneId: string, input: CreateSceneFeedbackInput) =>
    request<{ id: string }>(`/scenes/${enc(sceneId)}/feedback`, { method: "POST", json: input }),

  // suggestions
  suggestScene: (text: string) => request<{ id: string }>("/suggestions", { method: "POST", json: { text } }),

  // recordings
  capabilities: () => request<Capabilities>("/recordings/capabilities"),
  createRecording: (input: CreateRecordingInput) => request<CreateRecordingResponse>("/recordings", { method: "POST", json: input }),
  completeRecording: (id: string) => request<RecordingDto>(`/recordings/${enc(id)}/complete`, { method: "POST" }),
  recordings: (signal?: AbortSignal) => request<RecordingDto[]>("/recordings", { signal }),
  recordingDownload: (id: string) => request<DownloadUrlResponse>(`/recordings/${enc(id)}/download`),
  deleteRecording: (id: string) => request<void>(`/recordings/${enc(id)}`, { method: "DELETE" }),

  // admin
  admin: {
    scenes: (signal?: AbortSignal) => request<AdminSceneDto[]>("/admin/scenes", { signal }),
    createScene: (input: CreateSceneInput) => request<AdminSceneDto>("/admin/scenes", { method: "POST", json: input }),
    updateScene: (id: string, input: UpdateSceneInput) => request<AdminSceneDto>(`/admin/scenes/${enc(id)}`, { method: "PATCH", json: input }),
    deleteScene: (id: string) => request<void>(`/admin/scenes/${enc(id)}`, { method: "DELETE" }),
    mediaUpload: (id: string, input: SceneMediaUploadInput) =>
      request<PresignedUpload>(`/admin/scenes/${enc(id)}/media`, { method: "POST", json: input }),
  },
};

export function errorMessage(err: unknown, fallback = "Something went wrong") {
  return err instanceof Error && err.message ? err.message : fallback;
}
