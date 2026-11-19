import type { Difficulty, Scene } from "@ishadow/shared";

export interface SceneFilter {
  /** Free text: matches title, character, show and tags. */
  q: string;
  difficulty: Difficulty | "all";
  tags: string[];
}

export const EMPTY_FILTER: SceneFilter = { q: "", difficulty: "all", tags: [] };

const DIFFICULTIES = new Set<string>(["beginner", "intermediate", "advanced"]);

/** Read the filter from the URL (?q=&level=&tag=a&tag=b) so filtered views can be linked. */
export function filterFromParams(p: URLSearchParams): SceneFilter {
  const level = p.get("level") ?? "all";
  return {
    q: p.get("q") ?? "",
    difficulty: DIFFICULTIES.has(level) ? (level as Difficulty) : "all",
    tags: p.getAll("tag"),
  };
}

export function filterToParams(f: SceneFilter): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.difficulty !== "all") p.set("level", f.difficulty);
  for (const t of f.tags) p.append("tag", t);
  return p;
}

export const isFiltered = (f: SceneFilter) => f.q.trim() !== "" || f.difficulty !== "all" || f.tags.length > 0;

const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Every search term must match somewhere; every selected tag must be on the scene. */
export function filterScenes(scenes: Scene[], f: SceneFilter): Scene[] {
  const terms = norm(f.q).split(/\s+/).filter(Boolean);
  return scenes.filter((s) => {
    if (f.difficulty !== "all" && s.difficulty !== f.difficulty) return false;
    if (f.tags.some((t) => !s.tags.includes(t))) return false;
    if (terms.length === 0) return true;
    const hay = norm([s.title, s.character, s.show, ...s.tags].join(" "));
    return terms.every((t) => hay.includes(t));
  });
}

/** Tags across all scenes, most common first. */
export function popularTags(scenes: Scene[], limit = 8): string[] {
  const count = new Map<string, number>();
  for (const s of scenes) for (const t of s.tags) count.set(t, (count.get(t) ?? 0) + 1);
  return [...count.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([t]) => t);
}
