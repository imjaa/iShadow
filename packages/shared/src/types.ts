export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface Scene {
  id: string;
  slug: string;
  title: string;
  character: string;
  show: string;
  difficulty: Difficulty;
  durationSec: number;
  /** Absolute URL to the scene video (mp4/webm). */
  videoUrl: string;
  /** Absolute URL to the poster image. */
  posterUrl: string;
  /** Absolute URL to the WebVTT subtitle file. */
  subtitlesUrl: string;
  tags: string[];
}

/** A single word with timings in seconds (relative to media start). */
export interface CueWord {
  text: string;
  start: number;
  end: number;
}

/** One subtitle line. Times are in seconds. */
export interface CueLine {
  id: string;
  start: number;
  end: number;
  text: string;
  words?: CueWord[];
  /** Speaker from a WebVTT `<v Name>` voice tag, if present. */
  speaker?: string;
}
