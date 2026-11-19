import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, ChevronLeft, Clapperboard, Flame, LogIn, LogOut, MoreHorizontal, Play, Settings, Shield, User, Video, type LucideIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation, useMatch, useNavigate, useOutlet } from "react-router";
import { motion as tokens } from "@ishadow/ui-tokens";
import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/Logo";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/hooks/useAuth";
import { useLastScene } from "@/hooks/useLastScene";
import { api } from "@/lib/api";
import { authClient, signInPath } from "@/lib/auth";
import { SCENES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";

const COLLAPSE_KEY = "ishadow:sidebar-collapsed";

interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  admin?: boolean;
  /** Also active on these path prefixes (a scene page belongs to Scenes). */
  alsoActive?: string[];
}

const NAV: NavItem[] = [
  { to: SCENES_PATH, label: "Scenes", Icon: Clapperboard, alsoActive: ["/scene/"] },
  { to: "/me/progress", label: "Progress", Icon: BarChart3 },
  { to: "/me/recordings", label: "Recordings", Icon: Video },
  { to: "/admin/scenes", label: "Manage scenes", Icon: Shield, admin: true },
];

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * Layout for the app pages: a left sidebar (logo, Scenes / Progress / Recordings,
 * Continue practicing, profile) on md+ and a bottom tab bar on phones. The sidebar
 * stays mounted across navigation; only the page content fades.
 *
 * On a scene page the sidebar auto-collapses to an icon rail to give the video and
 * script room; expanding it there is temporary. Elsewhere the choice is remembered.
 */
export function AppShell() {
  const location = useLocation();
  const outlet = useOutlet();
  const onScene = !!useMatch("/scene/:slug");
  const [collapsedPref, setCollapsedPref] = useState(readCollapsed);
  const [sceneExpanded, setSceneExpanded] = useState(false);

  useEffect(() => setSceneExpanded(false), [location.pathname]);

  const collapsed = onScene ? !sceneExpanded : collapsedPref;
  const toggle = () => {
    if (onScene) return setSceneExpanded((v) => !v);
    setCollapsedPref((v) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, v ? "0" : "1");
      } catch {
        /* storage unavailable: the choice just isn't remembered */
      }
      return !v;
    });
  };

  return (
    <div className="flex min-h-dvh">
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className="min-w-0 flex-1 pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
        <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo({ top: 0, behavior: "instant" })}>
          <motion.div key={location.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {outlet}
          </motion.div>
        </AnimatePresence>
      </div>
      <BottomTabs />
    </div>
  );
}

/* ───────────────────────────── sidebar (md+) ───────────────────────────── */

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { isAdmin } = useAuth();
  const { pathname } = useLocation();
  const { last } = useLastScene();
  const items = NAV.filter((n) => !n.admin || isAdmin);
  const continueTo = last ? `/scene/${last.slug}` : SCENES_PATH;

  return (
    <aside
      aria-label="App"
      className={cn(
        "sticky top-0 z-header hidden h-dvh shrink-0 flex-col border-r border-glass bg-night/40 px-3 py-5 transition-[width] duration-base ease-out md:flex",
        collapsed ? "w-[76px]" : "w-64",
      )}
    >
      {/* Brand + collapse */}
      <div className={cn("mb-6 flex items-center", collapsed ? "flex-col gap-3" : "justify-between px-2")}>
        {collapsed ? (
          <Link
            to="/"
            aria-label="iShadow home"
            className="grid size-10 place-items-center rounded-lg bg-ember-500/15 font-display text-2xl leading-none text-ember-500"
          >
            i
          </Link>
        ) : (
          <Logo className="text-[26px]" />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="grid size-8 place-items-center rounded-md text-steel-400 transition-colors duration-fast hover:bg-white/[0.06] hover:text-steel-50"
        >
          <ChevronLeft className={cn("size-4 transition-transform duration-base", collapsed && "rotate-180")} aria-hidden />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Main" className="flex flex-col gap-1">
        {items.map(({ to, label, Icon, alsoActive }) => {
          const active = pathname === to || pathname.startsWith(`${to}/`) || !!alsoActive?.some((p) => pathname.startsWith(p));
          return (
            <Link
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3 rounded-lg text-[15px] font-medium transition-colors duration-fast",
                collapsed ? "justify-center" : "px-3",
                active ? "text-steel-50" : "text-steel-400 hover:bg-white/[0.04] hover:text-steel-100",
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  aria-hidden
                  className="absolute inset-0 rounded-lg border border-glass bg-white/[0.07]"
                  transition={{ type: "spring", ...tokens.spring }}
                />
              )}
              <Icon className={cn("relative size-5 shrink-0", active && "text-ember-400")} aria-hidden />
              {!collapsed && <span className="relative truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Primary action */}
      <Link
        to={continueTo}
        title={collapsed ? (last ? `Continue: ${last.title}` : "Start practicing") : undefined}
        aria-label={collapsed ? (last ? `Continue practicing ${last.title}` : "Start practicing") : undefined}
        className={cn("btn-primary mt-6 h-12 text-[15px]", collapsed ? "mx-auto w-12 px-0" : "w-full px-4")}
      >
        <Play className="size-4 shrink-0" fill="currentColor" strokeWidth={1.75} aria-hidden />
        {!collapsed && <span className="truncate">{last ? "Continue practicing" : "Start practicing"}</span>}
      </Link>
      {!collapsed && last && (
        <p className="mt-2 truncate px-1 text-center text-xs text-steel-400" title={last.title}>
          {last.title}
        </p>
      )}

      <div className="mt-auto pt-6">
        <ProfileCard collapsed={collapsed} />
      </div>
    </aside>
  );
}

/* ───────────────────────────── profile card ───────────────────────────── */

function ProfileCard({ collapsed }: { collapsed: boolean }) {
  const { user, isPending, isSignedIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const stats = useAsync((signal) => (isSignedIn ? api.stats(signal) : Promise.resolve(null)), [isSignedIn]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => setOpen(false), [location.pathname]);

  if (isPending) {
    return <div className={cn("skeleton rounded-xl", collapsed ? "mx-auto size-11" : "h-[60px]")} aria-hidden />;
  }

  // Signed out or guest: a sign-in card in the profile's place.
  if (!isSignedIn || !user) {
    const to = signInPath(`${location.pathname}${location.search}`);
    return collapsed ? (
      <Link to={to} aria-label="Sign in" title="Sign in" className="mx-auto grid size-11 place-items-center rounded-xl border border-glass bg-white/[0.04] text-steel-200 hover:text-steel-50">
        <LogIn className="size-5" aria-hidden />
      </Link>
    ) : (
      <div className="rounded-xl border border-glass bg-white/[0.03] p-3">
        <p className="text-sm font-medium text-steel-100">Save your progress</p>
        <p className="mt-0.5 text-xs text-steel-400">Sign in to keep streaks, favorites and duets.</p>
        <Link to={to} className="btn-primary mt-3 h-9 w-full text-sm">
          <LogIn className="size-4" aria-hidden /> Sign in
        </Link>
      </div>
    );
  }

  const name = user.displayName || user.name;
  const streak = stats.status === "success" && stats.data ? stats.data.currentStreak : null;
  const item = "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-steel-200 transition-colors hover:bg-white/[0.06] hover:text-steel-50";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl text-left transition-colors duration-fast hover:bg-white/[0.04]",
          collapsed ? "justify-center p-1" : "p-2",
          open && "bg-white/[0.06]",
        )}
      >
        <Avatar name={name} src={user.avatarUrl || user.image} className="size-10 shrink-0 text-sm" />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold text-steel-50">{name}</span>
              <span className="mt-0.5 flex items-center gap-1 text-xs text-steel-400">
                <Flame className="size-3.5 text-ember-500" aria-hidden />
                {streak === null ? "…" : `${streak} day streak`}
              </span>
            </span>
            <MoreHorizontal className="size-4 shrink-0 text-steel-400" aria-hidden />
          </>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } }}
            exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
            className={cn(
              "absolute bottom-full z-dropdown mb-2 w-60 origin-bottom-left rounded-xl border border-white/[0.08] bg-iron/95 p-1.5 shadow-raised backdrop-blur-xl",
              collapsed ? "left-0" : "inset-x-0 w-auto",
            )}
          >
            <div className="border-b border-white/[0.06] px-2.5 pb-2.5 pt-1.5">
              <p className="truncate text-sm font-semibold text-steel-50">{name}</p>
              <p className="truncate text-xs text-steel-400">{user.email}</p>
            </div>
            <div className="py-1">
              <Link to="/account" role="menuitem" className={item}>
                <Settings className="size-4" aria-hidden /> Account
              </Link>
            </div>
            <button
              type="button"
              role="menuitem"
              className={cn(item, "border-t border-white/[0.06] pt-2.5")}
              onClick={async () => {
                await authClient.signOut();
                navigate(SCENES_PATH);
              }}
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────────── bottom tabs (phones) ───────────────────────────── */

function BottomTabs() {
  const { pathname } = useLocation();
  const { user, isSignedIn } = useAuth();
  const profileTo = isSignedIn ? "/account" : signInPath(pathname);
  const tabs: { to: string; label: string; icon: ReactNode; active: boolean }[] = [
    ...NAV.filter((n) => !n.admin).map(({ to, label, Icon, alsoActive }) => ({
      to,
      label,
      icon: <Icon className="size-[22px]" aria-hidden />,
      active: pathname === to || pathname.startsWith(`${to}/`) || !!alsoActive?.some((p) => pathname.startsWith(p)),
    })),
    {
      to: profileTo,
      label: isSignedIn ? "Profile" : "Sign in",
      icon:
        isSignedIn && user ? (
          <Avatar name={user.displayName || user.name} src={user.avatarUrl || user.image} className="size-6 text-xs" />
        ) : (
          <User className="size-[22px]" aria-hidden />
        ),
      active: pathname === "/account",
    },
  ];

  return (
    <nav
      aria-label="Main"
      className="glass fixed inset-x-0 bottom-0 z-header flex border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {tabs.map((t) => (
        <Link
          key={t.label}
          to={t.to}
          aria-current={t.active ? "page" : undefined}
          className={cn(
            "flex h-[4.25rem] flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-fast",
            t.active ? "text-ember-400" : "text-steel-400 hover:text-steel-100",
          )}
        >
          {t.icon}
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
