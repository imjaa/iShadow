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
 * Slim in-page toolbar (the app's navigation lives in the sidebar): optional back
 * button, breadcrumb, keyboard cheatsheet and page actions. Used by the scene studio.
 */
export function PageToolbar({
  crumbs,
  back,
  actions,
  shortcuts,
  wide,
}: {
  /** Breadcrumb, e.g. Scenes / <scene title>. */
  crumbs?: Crumb[];
  /** Shows a back chevron before the breadcrumb. */
  back?: { to: string; label: string };
  /** Page-specific controls on the right (e.g. Record). */
  actions?: ReactNode;
  /** Enables the keyboard cheatsheet (also opened with `?`). */
  shortcuts?: Shortcut[];
  /** Full-width layout (the studio) instead of the page container. */
  wide?: boolean;
}) {
  return (
    <header className="glass sticky top-0 z-header shrink-0 border-x-0 border-t-0 shadow-none">
      <div className={cn("mx-auto flex h-16 items-center gap-2 px-4 sm:gap-4 sm:px-6", wide ? "max-w-[1680px]" : "max-w-6xl")}>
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
