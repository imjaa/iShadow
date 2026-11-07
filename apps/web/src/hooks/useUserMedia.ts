import { useCallback, useEffect, useRef, useState } from "react";

export type UserMediaErrorKind = "denied" | "not-found" | "in-use" | "insecure" | "unsupported" | "unknown";

export type UserMediaState =
  | { status: "idle" }
  | { status: "requesting" }
  | { status: "ready"; stream: MediaStream; hasVideo: boolean; hasAudio: boolean }
  | { status: "error"; kind: UserMediaErrorKind; message: string };

const VIDEO: MediaTrackConstraints = { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
const AUDIO: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

function classify(err: unknown): { kind: UserMediaErrorKind; message: string } {
  const name = err instanceof DOMException ? err.name : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return {
        kind: "denied",
        message: "Camera and microphone access was blocked. Allow it in your browser's site settings (the icon left of the address bar), then try again.",
      };
    case "NotFoundError":
    case "OverconstrainedError":
      return { kind: "not-found", message: "No camera or microphone was found." };
    case "NotReadableError":
    case "AbortError":
      return { kind: "in-use", message: "Your camera or mic is busy. Close other apps using it (Zoom, Meet…) and try again." };
    case "SecurityError":
      return { kind: "insecure", message: "Camera access needs HTTPS (or localhost)." };
    default:
      return { kind: "unknown", message: err instanceof Error ? err.message : "Couldn't start the camera." };
  }
}

/**
 * Camera + mic, with graceful fallbacks: if one device is missing, continue
 * with the other (audio-only or video-only).
 */
export function useUserMedia() {
  const [state, setState] = useState<UserMediaState>({ status: "idle" });
  const streamRef = useRef<MediaStream | null>(null);
  const reqId = useRef(0);

  const stop = useCallback(() => {
    reqId.current++;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setState({ status: "idle" });
  }, []);

  const start = useCallback(async () => {
    const id = ++reqId.current;
    if (!window.isSecureContext) return setState({ status: "error", kind: "insecure", message: "Camera access needs HTTPS (or localhost)." });
    if (!navigator.mediaDevices?.getUserMedia)
      return setState({ status: "error", kind: "unsupported", message: "This browser can't access the camera." });

    setState({ status: "requesting" });
    let stream: MediaStream | null = null;
    let lastErr: unknown;
    for (const constraints of [{ video: VIDEO, audio: AUDIO }, { audio: AUDIO }, { video: VIDEO }]) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastErr = err;
        // Only fall back when a device is missing. A denied permission applies to everything.
        const name = err instanceof DOMException ? err.name : "";
        if (name !== "NotFoundError" && name !== "OverconstrainedError") break;
      }
    }

    if (id !== reqId.current) {
      stream?.getTracks().forEach((t) => t.stop()); // superseded / unmounted
      return;
    }
    if (!stream) return setState({ status: "error", ...classify(lastErr) });

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = stream;
    setState({
      status: "ready",
      stream,
      hasVideo: stream.getVideoTracks().length > 0,
      hasAudio: stream.getAudioTracks().length > 0,
    });
  }, []);

  useEffect(() => stop, [stop]);

  return { state, start, stop };
}
