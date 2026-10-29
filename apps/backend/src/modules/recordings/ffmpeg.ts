import { spawn } from "node:child_process";

let availability: Promise<boolean> | null = null;

/** Check (once) whether ffmpeg can be executed. */
export function isFfmpegAvailable(ffmpegPath: string): Promise<boolean> {
  availability ??= new Promise((resolve) => {
    const p = spawn(ffmpegPath, ["-version"], { stdio: "ignore" });
    p.on("error", () => resolve(false));
    p.on("close", (code) => resolve(code === 0));
  });
  return availability;
}

export interface ConvertOptions {
  ffmpegPath: string;
  input: string;
  output: string;
  timeoutMs?: number;
}

/** WebM (VP8/VP9 + Opus) → MP4 (H.264 + AAC) that plays on TikTok/iOS. */
export function convertToMp4({ ffmpegPath, input, output, timeoutMs = 5 * 60_000 }: ConvertOptions): Promise<void> {
  const args = [
    "-hide_banner",
    "-loglevel", "error",
    "-y",
    "-i", input,
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "22",
    "-pix_fmt", "yuv420p", // widest player compatibility
    "-r", "30", // MediaRecorder output is VFR; make it constant
    "-c:a", "aac",
    "-b:a", "160k",
    "-ar", "48000",
    "-movflags", "+faststart",
    output,
  ];

  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", (d: Buffer) => {
      stderr = (stderr + d.toString()).slice(-4000);
    });
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      reject(new Error("ffmpeg timed out"));
    }, timeoutMs);
    proc.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}: ${stderr.trim()}`));
    });
  });
}
