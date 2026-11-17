import { useCallback, useEffect, useRef, useState } from "react";

/** Region Capture API (Chrome/Edge 104+); not in TS's DOM lib yet. */
declare global {
  interface Window {
    CropTarget?: { fromElement(el: Element): Promise<unknown> };
  }
}
interface CroppableTrack extends MediaStreamTrack {
  cropTo(target: unknown): Promise<void>;
}

export interface TabCapture {
  /** Plays the cropped capture; the compositor draws from it. Not attached to the DOM. */
  video: HTMLVideoElement;
  /** The tab's audio (the YouTube scene), or null if the user didn't share tab audio. */
  audio: MediaStream | null;
}

export type TabCaptureState =
  | { status: "idle" }
  | { status: "requesting" }
  | ({ status: "active" } & TabCapture)
  | { status: "error"; message: string };

/**
 * Captures this tab with getDisplayMedia and crops it to one element (the
 * YouTube player), so a cross-origin video can be composited and recorded.
 * The capture is reused across retakes and stopped when the studio closes.
 */
export function useTabCapture() {
  const [state, setState] = useState<TabCaptureState>({ status: "idle" });
  const streamRef = useRef<MediaStream | null>(null);
  const activeRef = useRef<TabCapture | null>(null);

  const stop = useCallback(() => {
    const videoTrack = streamRef.current?.getVideoTracks()[0] as CroppableTrack | undefined;
    if (videoTrack?.cropTo) {
      void videoTrack.cropTo(null).catch(() => {});
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    activeRef.current = null;
    setState({ status: "idle" });
  }, []);

  /** Call from a click (or keypress): the share prompt needs a user gesture. */
  const ensure = useCallback(
    async (target: HTMLElement | null): Promise<TabCapture | null> => {
      if (activeRef.current) return activeRef.current;
      if (!target || !window.CropTarget) {
        setState({ status: "error", message: "The scene player isn't ready yet. Try again in a moment." });
        return null;
      }
      setState({ status: "requesting" });

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          // Without a size hint Chrome captures at a reduced resolution; ask for full HD so the
          // cropped player area comes through at (up to) its on-screen pixel size.
          video: { displaySurface: "browser", width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
          // Raw tab audio, and keep playing it to the user's speakers/headphones.
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false },
          preferCurrentTab: true, // Chrome: offer "this tab" directly
          selfBrowserSurface: "include",
          surfaceSwitching: "exclude",
          systemAudio: "exclude",
          monitorTypeSurfaces: "exclude",
        } as DisplayMediaStreamOptions);
      } catch (err) {
        const cancelled = err instanceof DOMException && err.name === "NotAllowedError";
        setState({
          status: "error",
          message: cancelled
            ? "Tab sharing was cancelled. It's how the YouTube scene's picture and sound get into your duet."
            : `Couldn't share the tab: ${err instanceof Error ? err.message : String(err)}`,
        });
        return null;
      }

      const track = stream.getVideoTracks()[0] as CroppableTrack | undefined;
      try {
        if (!track) throw new Error("no video track");
        // Only works when the user shared *this* tab; rejects for other tabs/windows/screens.
        await track.cropTo(await window.CropTarget.fromElement(target));
      } catch {
        stream.getTracks().forEach((t) => t.stop());
        setState({ status: "error", message: 'Please choose "This tab" in the share dialog, not another tab, window or screen.' });
        return null;
      }

      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.srcObject = new MediaStream([track]);
      await video.play().catch(() => {});

      const audioTracks = stream.getAudioTracks();
      const capture: TabCapture = { video, audio: audioTracks.length ? new MediaStream(audioTracks) : null };

      // The user clicked Chrome's "Stop sharing" bar.
      track.addEventListener("ended", () => {
        if (streamRef.current === stream) stop();
      });

      streamRef.current = stream;
      activeRef.current = capture;
      setState({ status: "active", ...capture });
      return capture;
    },
    [stop],
  );

  useEffect(() => stop, [stop]);

  return { state, ensure, stop };
}
