import { motion } from "framer-motion";
import { AlertTriangle, Camera, Circle, FlipHorizontal2, Headphones, MonitorUp, Square, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { type CueLine, type Scene, formatTime } from "@ishadow/shared";
import { useDuetRecorder } from "@/hooks/useDuetRecorder";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import type { PlayerHandle } from "@/hooks/usePlayer";
import { useTabCapture } from "@/hooks/useTabCapture";
import { useUserMedia } from "@/hooks/useUserMedia";
import { canCaptureTab, checkRecordingSupport } from "@/lib/media-support";
import type { DuetLayout } from "@/recording/compositor";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import type { DockRect } from "@/components/player/VideoPlayer";
import { Dropdown } from "@/components/ui/dropdown";
import { Countdown } from "./Countdown";
import { MicMeter } from "./MicMeter";
import { LayoutPicker } from "./LayoutPicker";
import { RecordingPreview } from "./RecordingPreview";

export function RecordStudio({
  scene,
  player,
  cues,
  initialCueIndex,
  onClose,
  onDockChange,
}: {
  scene: Scene;
  player: PlayerHandle;
  cues: CueLine[];
  initialCueIndex: number;
  onClose: () => void;
  /** Where the page's YouTube player should be pinned (the "Live scene" slot), or null. */
  onDockChange: (rect: DockRect | null) => void;
}) {
  const support = useMemo(checkRecordingSupport, []);
  const media = useUserMedia();
  const [camEl, setCamEl] = useState<HTMLVideoElement | null>(null);
  const [layout, setLayout] = useState<DuetLayout>("split");
  const [mirror, setMirror] = useState(true);
  const [startFrom, setStartFrom] = useState<"beginning" | "line">(initialCueIndex > 0 ? "line" : "beginning");

  const tabCapture = useTabCapture();
  const [skipCapture, setSkipCapture] = useState(false);
  const isYouTube = player.mode === "youtube";
  /** YouTube scene in a browser that can capture this tab → record the real picture + sound. */
  const captureMode = isYouTube && canCaptureTab() && !skipCapture;
  /** Show live YouTube player in all browsers so the user can watch & shadow. */
  const showLiveSlot = isYouTube;
  const capture = tabCapture.state.status === "active" ? tabCapture.state : null;

  const ready = media.state.status === "ready" ? media.state : null;
  const recorder = useDuetRecorder({
    player,
    cues,
    layout,
    mirror,
    camera: ready?.hasVideo ? camEl : null,
    micStream: ready?.hasAudio ? ready.stream : null,
    posterUrl: scene.posterUrl,
    mimeType: support.ok ? support.mimeType : "",
    sceneCapture: captureMode ? capture : null,
  });
  const busy = recorder.phase === "countdown" || recorder.phase === "recording";

  // Ask for camera/mic when the studio opens.
  const { start: startMedia } = media;
  useEffect(() => {
    if (support.ok) void startMedia();
  }, [support.ok, startMedia]);

  useEffect(() => {
    if (camEl && ready) {
      camEl.srcObject = ready.stream;
      void camEl.play().catch(() => {});
    }
  }, [camEl, ready]);

  // Pin the page's YouTube player over the "Live scene" slot (tab capture records what's on screen).
  const [slotEl, setSlotEl] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!slotEl) return;
    const update = () => {
      const r = slotEl.getBoundingClientRect();
      onDockChange({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    update();
    const raf = requestAnimationFrame(update);
    const ro = new ResizeObserver(update);
    ro.observe(slotEl);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true); // the studio body scrolls on small screens
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      onDockChange(null);
    };
  }, [slotEl, onDockChange]);

  // Stop tab capture when recording completes or stops, so Chrome immediately removes its
  // Region Capture highlight rectangle and the "Sharing this tab" browser notification bar.
  useEffect(() => {
    if (recorder.phase === "done") {
      tabCapture.stop();
      onDockChange(null);
    }
  }, [recorder.phase, tabCapture, onDockChange]);

  const close = useCallback(() => {
    recorder.stop();
    tabCapture.stop();
    onDockChange(null);
    media.stop();
    player.pause();
    onClose();
  }, [recorder, tabCapture, media, player, onClose, onDockChange]);

  const startCue = cues[initialCueIndex];
  const fromTime = startFrom === "line" && startCue ? startCue.start : 0;
  const canRecord = support.ok && !!ready;

  const toggleRecord = useCallback(async () => {
    if (recorder.phase === "recording" || recorder.phase === "countdown") {
      recorder.stop();
      tabCapture.stop();
      return;
    }
    if (recorder.phase === "done") return recorder.reset(); // R = retake from the preview
    if (!canRecord) return;
    if (captureMode) {
      // Must run inside this click/keypress: Chrome asks to share the tab (only the first time).
      const cap = await tabCapture.ensure(player.frameRef.current);
      if (!cap) return; // cancelled / wrong tab → message shown below the Record button
      return void recorder.start(fromTime, cap);
    }
    void recorder.start(fromTime);
  }, [recorder, canRecord, fromTime, captureMode, tabCapture, player.frameRef]);

  useKeyboardShortcuts({
    KeyR: () => void toggleRecord(),
    Escape: () => (busy ? (recorder.stop(), tabCapture.stop()) : close()),
    Space: () => {}, // swallow so the page player doesn't toggle behind the studio
  });

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } }}
      exit={{ opacity: 0, scale: 0.985, transition: { duration: 0.22 } }}
      className="grain fixed inset-0 z-overlay flex flex-col bg-void/95 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Duet studio"
    >
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-6">
        <Camera className="size-4 text-ember-500" aria-hidden />
        <h2 className="font-display text-xl tracking-display text-steel-50">Duet Studio</h2>
        <span className="hidden truncate text-sm text-steel-400 sm:inline">{scene.title}</span>
        {recorder.phase === "recording" && (
          <Badge variant="live" dot className="ml-2 font-mono tabular-nums" role="status" aria-label={`Recording, ${formatTime(recorder.elapsed)}`}>
            REC {formatTime(recorder.elapsed)}
          </Badge>
        )}
        <Button variant="ghost" size="icon-sm" className="ml-auto" onClick={close} aria-label="Close studio (Esc)" disabled={busy}>
          <X />
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto p-4 sm:p-6 lg:flex-row lg:items-stretch lg:justify-center lg:gap-8">
        {/* Preview */}
        <div className="relative flex min-h-0 shrink-0 items-center justify-center lg:h-full">
          <div className="relative aspect-[9/16] h-[min(62vh,calc(100vw*16/9-2rem))] overflow-hidden rounded-xl bg-night ring-1 ring-white/[0.08] lg:h-full lg:max-h-[calc(100vh-8rem)]">
            {recorder.phase === "done" && recorder.recording ? (
              <video src={recorder.recording.url} controls playsInline autoPlay className="size-full bg-black object-contain" />
            ) : (
              <canvas ref={recorder.canvasRef} width={recorder.width} height={recorder.height} className="size-full" />
            )}
            <Countdown value={recorder.count} active={recorder.phase === "countdown"} />

            {!support.ok && (
              <Notice title="Recording isn't supported in this browser">
                <ul className="list-disc space-y-1 pl-4">
                  {support.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p className="mt-2">Try the latest Chrome, Edge, Firefox or Safari.</p>
              </Notice>
            )}
            {support.ok && media.state.status === "requesting" && (
              <Notice title="Waiting for camera & mic…">Allow access in the browser prompt.</Notice>
            )}
            {media.state.status === "error" && (
              <Notice title="Can't access camera / mic" action={<Button size="sm" onClick={() => void media.start()}>Try again</Button>}>
                {media.state.message}
              </Notice>
            )}
          </div>
          {/* hidden camera source for the compositor */}
          <video ref={setCamEl} muted playsInline className="pointer-events-none absolute size-px opacity-0" aria-hidden />
        </div>

        {/* Controls */}
        <aside aria-label="Studio settings" className={cn("flex w-full shrink-0 flex-col gap-5 lg:py-2", showLiveSlot ? "max-w-xl" : "max-w-sm")}>
          {recorder.phase === "done" && recorder.recording ? (
            <>
              <Section title="Your take">
                <RecordingPreview recording={recorder.recording} slug={scene.slug} sceneId={scene.id} layout={layout} onRetake={recorder.reset} />
              </Section>
            </>
          ) : (
            <>
              {showLiveSlot && (
                <Section title="Live scene">
                  {/* The page's YouTube player is pinned over this box */}
                  <div ref={setSlotEl} className="aspect-video w-full rounded-lg bg-black ring-1 ring-white/[0.08]" />
                  <p className="mt-2 text-xs text-steel-400">
                    {captureMode
                      ? capture
                        ? capture.audio
                          ? "Sharing this tab: the scene's picture and sound go into your duet."
                          : "Sharing this tab without audio: your take won't have the scene's sound."
                        : "This area is captured into your duet when you press Record."
                      : "The scene plays here live for you to watch while recording."}
                  </p>
                </Section>
              )}
              <Section title="Layout">
                <LayoutPicker value={layout} onChange={setLayout} disabled={busy} />
              </Section>
              <Section title="Start from">
                <Segmented
                  value={startFrom}
                  onChange={setStartFrom}
                  aria-label="Start from"
                  options={[
                    { value: "beginning", label: "Beginning" },
                    { value: "line", label: startCue ? `Line ${initialCueIndex + 1}` : "Current line" },
                  ]}
                />
                {startFrom === "line" && startCue && <p className="mt-2 line-clamp-2 text-xs italic text-steel-400">“{startCue.text}”</p>}
              </Section>
              <Section title="Camera & microphone">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant={mirror ? "secondary" : "outline"} size="sm" onClick={() => setMirror((m) => !m)} disabled={busy}>
                    <FlipHorizontal2 /> Mirror {mirror ? "on" : "off"}
                  </Button>
                  {media.mics.length > 0 && (
                    <Dropdown
                      side="bottom"
                      aria-label="Microphone"
                      label="Mic"
                      disabled={busy}
                      value={media.micId ?? media.mics[0]!.deviceId}
                      onChange={media.selectMic}
                      options={media.mics.map((d, i) => ({
                        value: d.deviceId,
                        label: <span className="inline-block max-w-[14rem] truncate align-bottom">{d.label || `Microphone ${i + 1}`}</span>,
                      }))}
                    />
                  )}
                </div>
                {ready?.hasAudio && <MicMeter stream={ready.stream} className="mt-3" />}
                {ready && (!ready.hasVideo || !ready.hasAudio) && (
                  <p className="mt-2 text-xs text-ember-400">
                    {!ready.hasVideo ? "No camera found: recording audio only." : "No microphone found: recording video only."}
                  </p>
                )}
              </Section>

              <div className="flex items-start gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-xs text-steel-400">
                <Headphones className="mt-0.5 size-4 shrink-0 text-steel-300" />
                Wear headphones so the scene audio doesn't leak into your mic.
                {player.mode === "demo" && " (Demo mode: no scene audio yet.)"}
              </div>
              {captureMode && !capture && (
                <div className="flex items-start gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] p-3 text-xs text-steel-300">
                  <MonitorUp className="mt-0.5 size-4 shrink-0 text-ember-400" />
                  <span>
                    When you press Record, Chrome asks to share this tab. Choose <b className="text-steel-100">This tab</b> and keep{" "}
                    <b className="text-steel-100">Also share tab audio</b> on. That's how the scene's picture and sound get into your duet.
                  </span>
                </div>
              )}
              {capture && !capture.audio && (
                <div className="flex items-start gap-2 rounded-lg border border-ember-500/25 bg-ember-500/[0.06] p-3 text-xs text-steel-300">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-ember-500" />
                  <span>
                    Tab audio isn't being shared. Click <b className="text-steel-100">Stop sharing</b> in Chrome's bar, then press Record again
                    with "Also share tab audio" on.
                  </span>
                </div>
              )}
              {captureMode && tabCapture.state.status === "error" && (
                <div className="rounded-lg border border-blood/30 bg-blood/[0.07] p-3 text-xs text-steel-300">
                  <p>{tabCapture.state.message}</p>
                  <button type="button" onClick={() => setSkipCapture(true)} className="mt-2 text-steel-400 underline underline-offset-2 hover:text-steel-100">
                    Record without the scene's video and sound instead
                  </button>
                </div>
              )}
              {isYouTube && !captureMode && (
                <div className="flex items-start gap-2 rounded-lg border border-ember-500/25 bg-ember-500/[0.06] p-3 text-xs text-steel-300">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-ember-500" />
                  <span>
                    {skipCapture
                      ? "Recording without the scene: your take will show the poster plus your camera and voice."
                      : "The scene plays live above for you to shadow. Due to browser restrictions, Firefox records the scene poster plus your camera and voice in the saved take (desktop Chrome/Edge supports full tab video capture)."}
                  </span>
                </div>
              )}
              {recorder.error && <p className="text-xs text-blood">{recorder.error}</p>}

              <Button
                size="lg"
                variant={busy ? "secondary" : "record"}
                onClick={() => void toggleRecord()}
                disabled={!canRecord || tabCapture.state.status === "requesting"}
                className="h-14 rounded-xl text-base"
              >
                {busy ? <Square className="fill-current" aria-hidden /> : <Circle className="fill-current" aria-hidden />}
                {recorder.phase === "countdown" ? "Cancel" : recorder.phase === "recording" ? "Stop" : "Record"}
                <kbd className="ml-1 rounded-sm border border-white/25 px-1 font-mono text-xs">R</kbd>
              </Button>
              <p className="-mt-3 text-center text-xs text-steel-400">Recording stops by itself when the scene ends.</p>
            </>
          )}
        </aside>
      </div>
    </motion.div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-steel-400">{title}</h3>
      {children}
    </section>
  );
}

function Notice({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-void/85 p-6">
      <div className={cn("max-w-xs text-center text-sm text-steel-400")}>
        <AlertTriangle className="mx-auto mb-3 size-6 text-ember-500" />
        <p className="mb-2 font-medium text-steel-100">{title}</p>
        <div className="text-left">{children}</div>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}
