/** MediaRecorder mime candidates, best first. Safari only supports MP4. */
const MIME_CANDIDATES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4;codecs=avc1,mp4a",
  "video/mp4",
];

export function pickRecorderMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  // Some Safari versions lack isTypeSupported; let the browser pick the default.
  if (typeof MediaRecorder.isTypeSupported !== "function") return "";
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

export const extensionFor = (mime: string) => (mime.includes("mp4") ? "mp4" : "webm");

export type SupportResult = { ok: true; mimeType: string } | { ok: false; reasons: string[] };

/** Feature-detect everything duet recording needs. */
export function checkRecordingSupport(): SupportResult {
  const reasons: string[] = [];
  if (!window.isSecureContext) reasons.push("The camera needs a secure page (HTTPS or localhost).");
  if (!navigator.mediaDevices?.getUserMedia) reasons.push("This browser can't access the camera or microphone.");
  if (typeof MediaRecorder === "undefined") reasons.push("This browser can't record video (MediaRecorder is missing).");
  if (typeof HTMLCanvasElement.prototype.captureStream !== "function")
    reasons.push("This browser can't record from a canvas (captureStream is missing).");
  if (typeof AudioContext === "undefined") reasons.push("The Web Audio API isn't available.");
  const mimeType = pickRecorderMimeType();
  if (reasons.length === 0 && mimeType === null) reasons.push("This browser can't record any video format we support.");
  return reasons.length ? { ok: false, reasons } : { ok: true, mimeType: mimeType ?? "" };
}

/**
 * Can we record a YouTube scene's picture + sound? Needs current-tab capture
 * with Region Capture (crop to an element), which only desktop Chrome/Edge have.
 */
export function canCaptureTab(): boolean {
  return (
    typeof window !== "undefined" &&
    "CropTarget" in window &&
    typeof navigator.mediaDevices?.getDisplayMedia === "function" &&
    // cropTo lives on Chrome's capture-specific track type, not on MediaStreamTrack.
    typeof (window as { BrowserCaptureMediaStreamTrack?: { prototype: { cropTo?: unknown } } }).BrowserCaptureMediaStreamTrack
      ?.prototype.cropTo === "function"
  );
}
