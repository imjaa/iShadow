import type { Scene } from "@shadowspeak/shared";

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK", `Can't reach the API at ${API_URL}. Is the backend running?`);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { code: string; message: string } } | null;
    throw new ApiError(res.status, body?.error?.code ?? "HTTP_ERROR", body?.error?.message ?? res.statusText);
  }
  return (await res.json()) as T;
}

export interface Capabilities {
  convert: boolean;
  maxUploadMb: number;
}

export const api = {
  listScenes: (signal?: AbortSignal) => request<Scene[]>("/scenes", { signal }),
  getScene: (slug: string, signal?: AbortSignal) =>
    request<Scene>(`/scenes/${encodeURIComponent(slug)}`, { signal }),
  capabilities: () => request<Capabilities>("/recordings/capabilities"),
};
