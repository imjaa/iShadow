import { API_URL, api } from "@/lib/api";

export type ConvertProgress =
  | { stage: "uploading"; ratio: number }
  | { stage: "converting"; ratio?: number; where: "server" | "browser" }
  | { stage: "loading-encoder" };

type OnProgress = (p: ConvertProgress) => void;

const FFMPEG_ARGS = [
  "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-r", "30",
  "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
];

/** Upload to POST /recordings/convert (ffmpeg on the server). */
function convertOnServer(blob: Blob, onProgress: OnProgress): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/recordings/convert`);
    xhr.responseType = "blob";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress({ stage: "uploading", ratio: e.loaded / e.total });
    };
    xhr.upload.onload = () => onProgress({ stage: "converting", where: "server" });
    xhr.onload = async () => {
      if (xhr.status === 200) return resolve(xhr.response as Blob);
      let message = `Server conversion failed (${xhr.status})`;
      try {
        const body = JSON.parse(await (xhr.response as Blob).text()) as { error?: { message?: string } };
        message = body.error?.message ?? message;
      } catch {
        /* non-JSON body */
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Network error while uploading"));
    const form = new FormData();
    form.append("file", blob, "recording.webm");
    xhr.send(form);
  });
}

/** In-browser fallback with ffmpeg.wasm (~30 MB download the first time, slower). */
async function convertInBrowser(blob: Blob, onProgress: OnProgress): Promise<Blob> {
  onProgress({ stage: "loading-encoder" });
  const [{ FFmpeg }, { fetchFile, toBlobURL }] = await Promise.all([import("@ffmpeg/ffmpeg"), import("@ffmpeg/util")]);
  const ffmpeg = new FFmpeg();
  const base = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm";
  await ffmpeg.load({
    coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm"),
  });
  ffmpeg.on("progress", ({ progress }) =>
    onProgress({ stage: "converting", where: "browser", ratio: Math.min(1, Math.max(0, progress)) }),
  );
  onProgress({ stage: "converting", where: "browser", ratio: 0 });
  try {
    await ffmpeg.writeFile("in.webm", await fetchFile(blob));
    const code = await ffmpeg.exec(["-i", "in.webm", ...FFMPEG_ARGS, "out.mp4"]);
    if (code !== 0) throw new Error(`ffmpeg.wasm exited with code ${code}`);
    const data = await ffmpeg.readFile("out.mp4");
    if (typeof data === "string") throw new Error("Unexpected ffmpeg output");
    return new Blob([new Uint8Array(data)], { type: "video/mp4" });
  } finally {
    ffmpeg.terminate();
  }
}

/** Convert to MP4: on the server if ffmpeg is installed there, otherwise in the browser. */
export async function convertToMp4(blob: Blob, onProgress: OnProgress = () => {}): Promise<Blob> {
  if (blob.type.startsWith("video/mp4")) return blob; // Safari already records MP4
  let serverCan = false;
  try {
    serverCan = (await api.capabilities()).convert;
  } catch {
    /* API unreachable → browser */
  }
  if (serverCan) {
    try {
      return await convertOnServer(blob, onProgress);
    } catch (err) {
      console.warn("[convert] server conversion failed, falling back to ffmpeg.wasm", err);
    }
  }
  return convertInBrowser(blob, onProgress);
}
