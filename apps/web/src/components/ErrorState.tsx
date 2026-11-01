import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./ui/button";

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-white/[0.06] bg-night p-8 text-center">
      <AlertTriangle className="size-7 text-ember-500" />
      <p className="font-medium text-steel-100">Something went wrong</p>
      <p className="text-sm text-steel-400">{error.message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw /> Retry
        </Button>
      )}
    </div>
  );
}
