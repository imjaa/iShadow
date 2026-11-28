import type { Request } from "express";
import { HttpError } from "./http-error";

/**
 * Tiny in-memory sliding-window limiter for low-stakes public writes (suggestions,
 * feedback). Keyed by user id when signed in, else by IP. Per process, which is
 * enough to stop floods; it resets on restart.
 */
export function createRateLimiter({ max, windowMs, message }: { max: number; windowMs: number; message: string }) {
  const hits = new Map<string, number[]>();
  return (req: Request) => {
    const key = req.auth?.user.id ?? `ip:${req.ip}`;
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) throw new HttpError(429, "TOO_MANY_REQUESTS", message);
    recent.push(now);
    hits.set(key, recent);
  };
}
