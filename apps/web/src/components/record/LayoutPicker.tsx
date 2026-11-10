import type { DuetLayout } from "@/recording/compositor";
import { cn } from "@/lib/utils";

const LAYOUTS: { value: DuetLayout; label: string; hint: string }[] = [
  { value: "split", label: "Split", hint: "Scene on top, you below" },
  { value: "pip", label: "Picture-in-picture", hint: "You in a corner bubble" },
];

function Glyph({ layout }: { layout: DuetLayout }) {
  return (
    <span className="relative block h-12 w-7 overflow-hidden rounded-[5px] border border-white/15 bg-night">
      {layout === "split" ? (
        <>
          <span className="absolute inset-x-0 top-0 h-1/2 bg-steel-600" />
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-ember-500/70" />
        </>
      ) : (
        <>
          <span className="absolute inset-0 bg-steel-600" />
          <span className="absolute right-0.5 top-1 h-4 w-2.5 rounded-[3px] bg-ember-500/80" />
        </>
      )}
    </span>
  );
}

export function LayoutPicker({ value, onChange, disabled }: { value: DuetLayout; onChange: (l: DuetLayout) => void; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Layout">
      {LAYOUTS.map((l) => (
        <button
          key={l.value}
          type="button"
          role="radio"
          aria-checked={value === l.value}
          disabled={disabled}
          onClick={() => onChange(l.value)}
          className={cn(
            "flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors disabled:opacity-40",
            value === l.value ? "border-ember-500/60 bg-ember-500/[0.07]" : "border-white/[0.06] bg-white/[0.02] hover:border-white/15",
          )}
        >
          <Glyph layout={l.value} />
          <span>
            <span className="block text-sm font-medium text-steel-100">{l.label}</span>
            <span className="block text-[11px] leading-tight text-steel-500">{l.hint}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
