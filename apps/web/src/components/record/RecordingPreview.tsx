import { CheckCircle2, Download, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { Recording } from "@/hooks/useDuetRecorder";
import { extensionFor } from "@/lib/media-support";
import { convertToMp4, type ConvertProgress } from "@/recording/convert";
import { downloadBlob } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/shell/ShortcutsPopover";
import type { DuetLayout } from "@/recording/compositor";
import { SaveToLibrary } from "./SaveToLibrary";

const stamp = () => new Date().toISOString().slice(0, 16).replace(/\D/g, ""); // "2026-11-16T15:55" → "202611161555"

/** 0..1 when the converter reports progress, otherwise undefined (indeterminate). */
const ratioOf = (p: ConvertProgress | null) => (p && "ratio" in p ? p.ratio : undefined);

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

function progressLabel(p: ConvertProgress | null) {
  if (!p) return "Converting…";
  if (p.stage === "uploading") return `Uploading ${Math.round(p.ratio * 100)}%`;
  if (p.stage === "loading-encoder") return "Loading encoder…";
  return p.ratio !== undefined ? `Converting ${Math.round(p.ratio * 100)}%` : "Converting…";
}

export function RecordingPreview({
  recording,
  slug,
  sceneId,
  layout,
  onRetake,
}: {
  recording: Recording;
  slug: string;
  sceneId: string;
  layout: DuetLayout;
  onRetake: () => void;
}) {
  const [converting, setConverting] = useState(false);
  const [progress, setProgress] = useState<ConvertProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mp4Size, setMp4Size] = useState<number | null>(null);
  const ext = extensionFor(recording.mimeType);
  const base = `ishadow-${slug}-${stamp()}`;

  const downloadMp4 = async () => {
    setConverting(true);
    setError(null);
    try {
      const mp4 = await convertToMp4(recording.blob, setProgress);
      setMp4Size(mp4.size);
      downloadBlob(mp4, `${base}.mp4`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed");
    } finally {
      setConverting(false);
      setProgress(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {ext !== "mp4" && (
          <Button onClick={downloadMp4} disabled={converting} title="Best for TikTok, Instagram and iPhone" className="h-auto min-h-12 flex-col gap-0 py-2 sm:col-span-2">
            <span className="inline-flex items-center gap-2">
              <Download /> {converting ? progressLabel(progress) : "Download MP4"}
            </span>
            <span className="text-xs font-normal opacity-75">{mp4Size ? `${mb(mp4Size)} · saved` : "Best for TikTok, Reels and iPhone"}</span>
          </Button>
        )}
        <Button variant="outline" onClick={() => downloadBlob(recording.blob, `${base}.${ext}`)} className="justify-between">
          <span className="inline-flex items-center gap-2">
            <Download /> {ext.toUpperCase()}
          </span>
          <span className="font-mono text-xs text-steel-400">{mb(recording.blob.size)}</span>
        </Button>
        <Button variant="secondary" onClick={onRetake} disabled={converting} className="justify-between">
          <span className="inline-flex items-center gap-2">
            <RotateCcw /> Retake
          </span>
          <Kbd>R</Kbd>
        </Button>
      </div>

      {converting && (
        <div
          role="progressbar"
          aria-label="MP4 conversion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={ratioOf(progress) !== undefined ? Math.round(ratioOf(progress)! * 100) : undefined}
          className="h-1 overflow-hidden rounded-full bg-white/10"
        >
          <div
            className={ratioOf(progress) !== undefined ? "h-full origin-left bg-ember-500 transition-transform duration-base" : "h-full w-1/3 animate-pulse bg-ember-500/60"}
            style={ratioOf(progress) !== undefined ? { transform: `scaleX(${ratioOf(progress)})` } : undefined}
          />
        </div>
      )}

      <p className="flex items-center gap-1.5 text-xs text-steel-400">
        <CheckCircle2 className="size-3.5 text-moss" aria-hidden />
        {Math.round(recording.durationSec)}s take · {recording.mimeType.split(";")[0]}
      </p>
      {error && (
        <p className="text-xs text-blood" role="alert">
          {error}
        </p>
      )}
      <div className="border-t border-white/[0.06] pt-3">
        <SaveToLibrary recording={recording} sceneId={sceneId} layout={layout} />
      </div>
    </div>
  );
}
