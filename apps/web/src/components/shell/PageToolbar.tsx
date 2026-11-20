import { ChevronLeft, ChevronRight } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";
import { type Shortcut, ShortcutsPopover } from "./ShortcutsPopover";

export interface Crumb {
  label: string;
  to?: string;
}

/**
 * Floating in-page toolbar (the app's navigation lives in the sidebar): optional back
 * button, breadcrumb, keyboard cheatsheet and page actions. Used by the scene studio.
 */
export function PageToolbar({
  crumbs,
  back,
  actions,
  shortcuts,
}: {
  /** Breadcrumb, e.g. Scenes / <scene title>. */
  crumbs?: Crumb[];
  /** Shows a back chevron before the breadcrumb. */
  back?: { to: string; label: string };
  /** Page-specific controls on the right (e.g. Record). */
  actions?: ReactNode;
  /** Enables the keyboard cheatsheet (also opened with `?`). */
  shortcuts?: Shortcut[];
}) {
  return (
    // Floating bar: inset by the page padding (so it spans exactly the content
    // width) with space above it, rounded, sticky while the page scrolls.
    <header className="sticky top-0 z-header shrink-0 px-4 pt-4 sm:px-6">
      {/* Frosted glass: translucent fill, strong blur with a little saturation boost,
          a light top-edge highlight and a soft drop shadow. */}
      <div className="relative flex h-14 items-center gap-2 overflow-hidden rounded-xl border border-white/[0.14] border-t-white/[0.32] bg-white/[0.04] bg-gradient-to-b from-white/[0.10] via-white/[0.025] to-transparent px-3 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),inset_0_0_24px_0_rgba(255,255,255,0.02),0_12px_36px_-8px_rgba(0,0,0,0.6)] backdrop-blur-2xl backdrop-saturate-180 sm:gap-4 sm:px-4">
        {/* Specular gleam across the top edge */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
          aria-hidden
        />

        {back && (
          <Link
            to={back.to}
            aria-label={back.label}
            className="-ml-2 grid size-10 shrink-0 place-items-center rounded-md text-steel-300 transition-colors duration-fast hover:bg-white/[0.06] hover:text-steel-50"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
        )}

        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1;
                return (
                  <Fragment key={`${c.label}-${i}`}>
                    {i > 0 && (
                      <li aria-hidden className="text-steel-600">
                        <ChevronRight className="size-4" />
                      </li>
                    )}
                    <li className={cn("min-w-0", last && "truncate")}>
                      {c.to && !last ? (
                        <Link to={c.to} className="inline-flex min-h-8 items-center rounded-sm px-1 text-steel-400 transition-colors duration-fast hover:text-steel-50">
                          {c.label}
                        </Link>
                      ) : (
                        <span aria-current={last ? "page" : undefined} className="truncate font-medium text-steel-100">
                          {c.label}
                        </span>
                      )}
                    </li>
                  </Fragment>
                );
              })}
            </ol>
          </nav>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {shortcuts && <ShortcutsPopover shortcuts={shortcuts} />}
          {actions}
        </div>
      </div>
    </header>
  );
}
