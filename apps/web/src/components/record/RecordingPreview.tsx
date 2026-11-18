import { Download, Loader2, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { Recording } from "@/hooks/useDuetRecorder";
import { extensionFor } from "@/lib/media-support";
import { convertToMp4, type ConvertProgress } from "@/recording/convert";
import { downloadBlob } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { DuetLayout } from "@/recording/compositor";
import { SaveToLibrary } from "./SaveToLibrary";

const stamp = () => new Date().toISOString().slice(0, 16).replace(/\D/g, ""); // "2026-11-16T15:55" → "202611161555"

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
  const ext = extensionFor(recording.mimeType);
  const base = `shadowspeak-${slug}-${stamp()}`;

  const downloadMp4 = async () => {
    setConverting(true);
    setError(null);
    try {
      const mp4 = await convertToMp4(recording.blob, setProgress);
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
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onRetake} disabled={converting}>
          <RotateCcw /> Retake
        </Button>
        <Button variant="outline" onClick={() => downloadBlob(recording.blob, `${base}.${ext}`)}>
          <Download /> {ext.toUpperCase()}
        </Button>
        {ext !== "mp4" && (
          <Button onClick={downloadMp4} disabled={converting} title="Best for TikTok, Instagram and iPhone">
            {converting ? <Loader2 className="animate-spin" /> : <Download />}
            {converting ? progressLabel(progress) : "MP4"}
          </Button>
        )}
      </div>
      <p className="text-xs text-steel-500">
        {Math.round(recording.durationSec)}s · {(recording.blob.size / 1024 / 1024).toFixed(1)} MB · {recording.mimeType}
      </p>
      {error && <p className="text-xs text-blood">{error}</p>}
      <div className="border-t border-white/[0.06] pt-3">
        <SaveToLibrary recording={recording} sceneId={sceneId} layout={layout} />
      </div>
    </div>
  );
}
