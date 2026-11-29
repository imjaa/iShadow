import type { RecordingDto } from "@ishadow/shared/api";
import { formatTime } from "@ishadow/shared";
import { AlertTriangle, Download, Film, Loader2, Play, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { PageMeta } from "@/components/PageMeta";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsync } from "@/hooks/useAsync";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/lib/features";
import { RecordingComingSoon } from "@/components/coming-soon/RecordingComingSoon";

export function MyRecordingsPage() {
  return FEATURES.recording ? <RecordingsLibrary /> : <RecordingsComingSoon />;
}

/** Shown while duet recording is switched off (see lib/features.ts). */
function RecordingsComingSoon() {
  return (
    <div className="min-h-dvh">
      <PageMeta title="My recordings · iShadow" />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        <p className="eyebrow">Your duets</p>
        <h1 className="mt-1 font-display text-4xl leading-none tracking-display text-steel-50 sm:text-5xl">
          My <span className="text-ember-500">recordings</span>
        </h1>
        <p className="mt-2 max-w-lg text-steel-300">Your saved duets will live here, ready to download and share.</p>
        <div className="mt-8 sm:mt-10">
          <RecordingComingSoon>
            <Link
              to="/scenes"
              className="btn-primary group h-12 px-7 text-[15px] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
            >
              <span className="grid size-6 place-items-center rounded-full bg-void/15">
                <Play className="size-3.5 fill-current" aria-hidden />
              </span>
              Practice a scene
            </Link>
          </RecordingComingSoon>
        </div>
      </main>
    </div>
  );
}

function RecordingsLibrary() {
  const list = useAsync((signal) => api.recordings(signal), []);
  const processing = list.status === "success" && list.data.some((r) => r.status === "processing" || r.status === "uploading");

  // Poll while something is converting.
  useEffect(() => {
    if (!processing) return;
    const t = setInterval(list.reload, 3000);
    return () => clearInterval(t);
  }, [processing, list.reload]);

  return (
    <div className="min-h-dvh pb-20">
      <PageMeta title="My recordings · iShadow" />
      <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <h1 className="font-display text-5xl tracking-display text-steel-50">My recordings</h1>
        <p className="mt-2 text-steel-400">Duets you saved to your library. Download links expire after a few minutes.</p>
        <div className="mt-8">
          {list.status === "loading" && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-night" />
              ))}
            </div>
          )}
          {list.status === "error" && <ErrorState error={list.error} onRetry={list.reload} />}
          {list.status === "success" && list.data.length === 0 && (
            <div className="glass-card flex flex-col items-center rounded-2xl px-6 py-16 text-center">
              <Film className="size-10 text-steel-400" />
              <p className="mt-4 text-lg font-semibold text-steel-100">No recordings yet</p>
              <p className="mt-1 max-w-sm text-sm text-steel-400">Record a duet on any scene, then press "Save to my library".</p>
              <Link to="/scenes" className={cn(buttonVariants(), "mt-6")}>
                Pick a scene
              </Link>
            </div>
          )}
          {list.status === "success" && list.data.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.data.map((r) => (
                <RecordingCard key={r.id} r={r} onChange={list.reload} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

const STATUS: Record<RecordingDto["status"], { label: string; cls: string }> = {
  uploading: { label: "Uploading", cls: "bg-white/10 text-steel-200" },
  processing: { label: "Processing", cls: "bg-ember-500/15 text-ember-400" },
  ready: { label: "Ready", cls: "bg-emerald-500/15 text-emerald-400" },
  failed: { label: "Failed", cls: "bg-blood/15 text-blood" },
};

function RecordingCard({ r, onChange }: { r: RecordingDto; onChange: () => void }) {
  const [busy, setBusy] = useState<null | "download" | "delete" | "retry">(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (kind: "download" | "delete" | "retry", fn: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const status = STATUS[r.status];
  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-night ring-1 ring-white/[0.06]">
      <div className="relative aspect-video bg-black">
        {r.scene?.posterUrl && <img src={r.scene.posterUrl} alt="" className="size-full object-cover opacity-70" loading="lazy" />}
        <span className={cn("absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", status.cls)}>
          {r.status === "processing" && <Loader2 className="size-3 animate-spin" />}
          {status.label}
        </span>
        <span className="glass absolute bottom-3 right-3 rounded-full px-2 py-0.5 font-mono text-xs text-steel-200">{formatTime(r.durationSec)}</span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="truncate font-display text-2xl tracking-display text-steel-50">{r.scene?.title ?? "Deleted scene"}</p>
        <p className="text-xs text-steel-400">
          {new Date(r.createdAt).toLocaleString()} · {r.layout === "split" ? "Split" : "Picture-in-picture"} · {(r.sizeBytes / 1024 / 1024).toFixed(1)} MB
        </p>
        {r.status === "failed" && r.error && (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-blood">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" /> {r.error}
          </p>
        )}
        {error && <p className="mt-2 text-xs text-blood">{error}</p>}
        <div className="mt-auto flex gap-2 pt-4">
          {r.status === "ready" && (
            <Button
              size="sm"
              disabled={busy !== null}
              onClick={() =>
                void run("download", async () => {
                  const { url } = await api.recordingDownload(r.id);
                  window.location.assign(url); // signed URL with Content-Disposition: attachment
                })
              }
            >
              {busy === "download" ? <Loader2 className="animate-spin" /> : <Download />} {r.hasMp4 ? "MP4" : "Download"}
            </Button>
          )}
          {r.status === "failed" && (
            <Button size="sm" variant="secondary" disabled={busy !== null} onClick={() => void run("retry", async () => void (await api.completeRecording(r.id), onChange()))}>
              {busy === "retry" ? <Loader2 className="animate-spin" /> : <RotateCcw />} Retry
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto text-steel-400 hover:text-blood"
            disabled={busy !== null}
            aria-label="Delete recording"
            onClick={() =>
              void run("delete", async () => {
                await api.deleteRecording(r.id);
                onChange();
              })
            }
          >
            {busy === "delete" ? <Loader2 className="animate-spin" /> : <Trash2 />}
          </Button>
        </div>
      </div>
    </div>
  );
}
