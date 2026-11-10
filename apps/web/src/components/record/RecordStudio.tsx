import { motion } from "framer-motion";
import { AlertTriangle, Camera, Circle, FlipHorizontal2, Headphones, Square, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { type CueLine, type Scene, formatTime } from "@shadowspeak/shared";
import { useDuetRecorder } from "@/hooks/useDuetRecorder";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import type { PlayerHandle } from "@/hooks/usePlayer";
import { useUserMedia } from "@/hooks/useUserMedia";
import { checkRecordingSupport } from "@/lib/media-support";
import type { DuetLayout } from "@/recording/compositor";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Countdown } from "./Countdown";
import { LayoutPicker } from "./LayoutPicker";
import { RecordingPreview } from "./RecordingPreview";

export function RecordStudio({
  scene,
  player,
  cues,
  initialCueIndex,
  onClose,
}: {
  scene: Scene;
  player: PlayerHandle;
  cues: CueLine[];
  initialCueIndex: number;
  onClose: () => void;
}) {
  const support = useMemo(checkRecordingSupport, []);
  const media = useUserMedia();
  const [camEl, setCamEl] = useState<HTMLVideoElement | null>(null);
  const [layout, setLayout] = useState<DuetLayout>("split");
  const [mirror, setMirror] = useState(true);
  const [startFrom, setStartFrom] = useState<"beginning" | "line">(initialCueIndex > 0 ? "line" : "beginning");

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

  const close = useCallback(() => {
    recorder.stop();
    media.stop();
    player.pause();
    onClose();
  }, [recorder, media, player, onClose]);

  const startCue = cues[initialCueIndex];
  const fromTime = startFrom === "line" && startCue ? startCue.start : 0;
  const canRecord = support.ok && !!ready;

  const toggleRecord = useCallback(() => {
    if (recorder.phase === "recording" || recorder.phase === "countdown") recorder.stop();
    else if (canRecord && recorder.phase !== "done") void recorder.start(fromTime);
  }, [recorder, canRecord, fromTime]);

  useKeyboardShortcuts({
    KeyR: toggleRecord,
    Escape: () => (busy ? recorder.stop() : close()),
    Space: () => {}, // swallow so the page player doesn't toggle behind the studio
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col bg-void/95 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Duet studio"
    >
      <header className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-6">
        <Camera className="size-4 text-ember-500" />
        <h2 className="font-display text-xl tracking-display text-steel-50">Duet Studio</h2>
        <span className="hidden truncate text-sm text-steel-500 sm:inline">{scene.title}</span>
        {recorder.phase === "recording" && (
          <Badge variant="live" className="ml-2 gap-1.5">
            <span className="size-1.5 animate-pulse rounded-full bg-steel-50" /> REC {formatTime(recorder.elapsed)}
          </Badge>
        )}
        <Button variant="ghost" size="icon-sm" className="ml-auto" onClick={close} aria-label="Close studio (Esc)" disabled={busy}>
          <X />
        </Button>
      </header>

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
        <aside className="flex w-full max-w-sm shrink-0 flex-col gap-5 lg:py-2">
          {recorder.phase === "done" && recorder.recording ? (
            <>
              <Section title="Your take">
                <RecordingPreview recording={recorder.recording} slug={scene.slug} onRetake={recorder.reset} />
              </Section>
            </>
          ) : (
            <>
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
                {startFrom === "line" && startCue && <p className="mt-2 line-clamp-2 text-xs italic text-steel-500">“{startCue.text}”</p>}
              </Section>
              <Section title="Camera">
                <Button variant={mirror ? "secondary" : "outline"} size="sm" onClick={() => setMirror((m) => !m)} disabled={busy}>
                  <FlipHorizontal2 /> Mirror {mirror ? "on" : "off"}
                </Button>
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
              {player.mode === "youtube" && (
                <div className="flex items-start gap-2 rounded-lg border border-ember-500/25 bg-ember-500/[0.06] p-3 text-xs text-steel-300">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-ember-500" />
                  <span>
                    This scene streams from YouTube, and browsers don't let a page capture a YouTube player's picture or sound.
                    Your take will show the poster plus your camera and voice. For a full duet export, add the clip as{" "}
                    <code className="text-ember-400">video.mp4</code>.
                  </span>
                </div>
              )}
              {recorder.error && <p className="text-xs text-blood">{recorder.error}</p>}

              <Button
                size="lg"
                variant={busy ? "secondary" : "destructive"}
                onClick={toggleRecord}
                disabled={!canRecord}
                className="h-14 text-base"
              >
                {busy ? <Square className="fill-current" /> : <Circle className="fill-current" />}
                {recorder.phase === "countdown" ? "Cancel" : recorder.phase === "recording" ? "Stop" : "Record"}
                <kbd className="ml-1 rounded border border-white/20 px-1 font-mono text-[10px]">R</kbd>
              </Button>
              <p className="-mt-3 text-center text-[11px] text-steel-600">Recording stops by itself when the scene ends.</p>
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
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-steel-500">{title}</h3>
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
