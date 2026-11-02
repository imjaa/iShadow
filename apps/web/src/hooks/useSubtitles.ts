import { type CueLine, ensureWordTimings, parseSubtitles } from "@shadowspeak/shared";
import { useAsync } from "./useAsync";

/** Fetch a .vtt/.srt file and parse it with the shared parser (word timings guaranteed). */
export function useSubtitles(url: string | undefined) {
  return useAsync<CueLine[]>(async (signal) => {
    if (!url) return [];
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Couldn't load subtitles (${res.status})`);
    return ensureWordTimings(parseSubtitles(await res.text()));
  }, [url]);
}
