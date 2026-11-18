import { CheckCircle2, CloudUpload, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import type { Recording } from "@/hooks/useDuetRecorder";
import { useAuth } from "@/hooks/useAuth";
import type { DuetLayout } from "@/recording/compositor";
import { ApiError, api, errorMessage } from "@/lib/api";
import { uploadToStorage } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResendButton } from "@/pages/auth/VerifyEmailPage";

type State = { step: "idle" } | { step: "uploading"; ratio: number } | { step: "saving" } | { step: "done" } | { step: "error"; message: string };

/**
 * "Save to my library": uploads the take straight to storage (presigned POST) with a
 * progress bar, then asks the backend to process it. Guests and unverified users are
 * told what to do; local download keeps working for everyone.
 */
export function SaveToLibrary({ recording, sceneId, layout }: { recording: Recording; sceneId: string; layout: DuetLayout }) {
  const { user, isSignedIn } = useAuth();
  const location = useLocation();
  const [state, setState] = useState<State>({ step: "idle" });
  const abort = useRef<AbortController | null>(null);

  if (!isSignedIn || !user) {
    const next = encodeURIComponent(location.pathname);
    return (
      <p className="text-xs text-steel-400">
        <Link to={`/sign-up?next=${next}`} className="font-medium text-ember-400 hover:text-ember-300">
          Create a free account
        </Link>{" "}
        to save duets to your library. Downloading works without one.
      </p>
    );
  }

  if (!user.emailVerified) {
    return (
      <div className="space-y-2 rounded-lg border border-white/[0.08] bg-black/20 p-3">
        <p className="text-xs text-steel-300">Confirm your email to save recordings to your library.</p>
        <ResendButton email={user.email} next={location.pathname} className="[&_button]:h-9 [&_button]:text-sm" />
      </div>
    );
  }

  const save = async () => {
    abort.current = new AbortController();
    try {
      setState({ step: "uploading", ratio: 0 });
      const { recording: rec, upload } = await api.createRecording({
        sceneId,
        mimeType: recording.mimeType,
        sizeBytes: recording.blob.size,
        durationSec: Math.max(0.1, recording.durationSec),
        layout,
      });
      // Upload with the base mime type: it must match the type the backend signed.
      const blob = new Blob([recording.blob], { type: rec.mimeType });
      await uploadToStorage(upload, blob, (ratio) => setState({ step: "uploading", ratio }), abort.current.signal);
      setState({ step: "saving" });
      await api.completeRecording(rec.id);
      setState({ step: "done" });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return setState({ step: "idle" });
      const message = err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED" ? "Confirm your email first." : errorMessage(err, "Upload failed");
      setState({ step: "error", message });
    }
  };

  if (state.step === "done") {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm text-emerald-400">
        <CheckCircle2 className="size-4" /> Saved to your library.
        <Link to="/me/recordings" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-ember-400")}>
          Open my recordings
        </Link>
      </div>
    );
  }

  const busy = state.step === "uploading" || state.step === "saving";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={save} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <CloudUpload />}
          {state.step === "uploading" ? `Uploading ${Math.round(state.ratio * 100)}%` : state.step === "saving" ? "Saving…" : "Save to my library"}
        </Button>
        {state.step === "uploading" && (
          <Button variant="ghost" size="sm" onClick={() => abort.current?.abort()}>
            Cancel
          </Button>
        )}
      </div>
      {state.step === "uploading" && (
        <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={Math.round(state.ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-ember-500 transition-[width] duration-200" style={{ width: `${state.ratio * 100}%` }} />
        </div>
      )}
      {state.step === "error" && <p className="text-xs text-blood">{state.message}</p>}
    </div>
  );
}
