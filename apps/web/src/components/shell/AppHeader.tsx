import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { motion as tokens } from "@ishadow/ui-tokens";
import { UserMenu } from "@/components/auth/UserMenu";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/hooks/useAuth";
import { SCENES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { type Shortcut, ShortcutsPopover } from "./ShortcutsPopover";

export interface Crumb {
  label: string;
  to?: string;
}

const NAV = [
  { to: SCENES_PATH, label: "Scenes", auth: false },
  { to: "/me/progress", label: "Progress", auth: true },
  { to: "/me/recordings", label: "Recordings", auth: true },
] as const;

/**
 * The one app header: sticky glass bar with logo, breadcrumb, route links
 * (ember underline on the active one), page actions, shortcuts and account.
 */
export function AppHeader({
  crumbs,
  back,
  actions,
  shortcuts,
  wide,
  hideNav,
}: {
  /** Breadcrumb after the logo, e.g. Scenes / <scene title>. */
  crumbs?: Crumb[];
  /** Shows a back chevron before the logo. */
  back?: { to: string; label: string };
  /** Page-specific controls before the account menu (e.g. Record). */
  actions?: ReactNode;
  /** Enables the keyboard cheatsheet (also opened with `?`). */
  shortcuts?: Shortcut[];
  /** Full-width layout (the studio) instead of the page container. */
  wide?: boolean;
  hideNav?: boolean;
}) {
  const { isSignedIn } = useAuth();
  const links = NAV.filter((l) => !l.auth || isSignedIn);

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
        <Logo className="shrink-0" />

        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center sm:flex">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1;
                return (
                  <Fragment key={`${c.label}-${i}`}>
                    <li aria-hidden className="text-steel-600">
                      <ChevronRight className="size-4" />
                    </li>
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

        {!hideNav && (
          <nav aria-label="Main" className="ml-4 hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end
                className={({ isActive }) =>
                  cn(
                    "relative rounded-md px-3 py-2 text-sm font-medium transition-colors duration-fast",
                    isActive ? "text-steel-50" : "text-steel-400 hover:text-steel-100",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {l.label}
                    {isActive && (
                      <motion.span
                        layoutId="app-nav-indicator"
                        aria-hidden
                        className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-ember-500 shadow-[0_0_12px] shadow-ember-500/60"
                        transition={{ type: "spring", ...tokens.spring }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {shortcuts && <ShortcutsPopover shortcuts={shortcuts} />}
          {actions}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
