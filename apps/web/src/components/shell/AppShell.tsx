import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  ChevronLeft,
  Clapperboard,
  Flame,
  Lightbulb,
  Lock,
  LogIn,
  LogOut,
  MoreHorizontal,
  Play,
  Settings,
  Shield,
  User,
  UserPlus,
  Video,
  type LucideIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation, useMatch, useNavigate, useOutlet } from "react-router";
import { motion as tokens } from "@ishadow/ui-tokens";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Logo } from "@/components/Logo";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/hooks/useAuth";
import { useLastScene } from "@/hooks/useLastScene";
import { useSuggestCard } from "@/hooks/useSuggestCard";
import { FOCUS_SUGGEST } from "@/components/catalog/SuggestSceneCard";
import { api } from "@/lib/api";
import { signInPath, signOutToLanding } from "@/lib/auth";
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
    <div
      className={cn("mx-auto flex min-h-dvh w-full", onScene ? "max-w-[1760px]" : "max-w-[1360px]")}
    >
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className="min-w-0 flex-1 pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
        {!onScene && <GuestBanner />}
        <AnimatePresence
          mode="wait"
          onExitComplete={() => window.scrollTo({ top: 0, behavior: "instant" })}
        >
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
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
  const { isAdmin, isLocked } = useAuth();
  const { pathname } = useLocation();
  const { last } = useLastScene();
  const items = NAV.filter((n) => !n.admin || isAdmin);
  const continueTo = last ? `/scene/${last.slug}` : SCENES_PATH;

  return (
    <aside
      aria-label="App"
      className={cn(
        "sticky top-0 z-header hidden h-dvh shrink-0 flex-col px-3 py-6 transition-[width] duration-base ease-out md:flex",
        collapsed ? "w-[76px]" : "w-60",
      )}
    >
      {/* Brand + collapse */}
      <div
        className={cn(
          "mb-6 flex items-center",
          collapsed ? "flex-col gap-3" : "justify-between px-2",
        )}
      >
        {collapsed ? (
          <Logo
            to={isLocked ? "/" : "/scenes"}
            markOnly
            className="grid size-10 place-items-center text-[26px]"
          />
        ) : (
          <Logo to={isLocked ? "/" : "/scenes"} wordmark="mixed" className="text-[22px]" />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="grid size-8 place-items-center rounded-md text-steel-400 transition-colors duration-fast hover:bg-white/[0.06] hover:text-steel-50"
        >
          <ChevronLeft
            className={cn("size-4 transition-transform duration-base", collapsed && "rotate-180")}
            aria-hidden
          />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Main" className="flex flex-col gap-1">
        {items.map(({ to, label, Icon, alsoActive }) => {
          // Signed out: every section is locked and leads to sign-in (then back here).
          const active =
            !isLocked &&
            (pathname === to ||
              pathname.startsWith(`${to}/`) ||
              !!alsoActive?.some((p) => pathname.startsWith(p)));
          const a11y = isLocked ? `${label} (sign in to unlock)` : label;
          return (
            <Link
              key={to}
              to={isLocked ? signInPath(to) : to}
              title={collapsed || isLocked ? a11y : undefined}
              aria-label={collapsed || isLocked ? a11y : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3 rounded-lg text-[15px] font-medium transition-colors duration-fast",
                collapsed ? "justify-center" : "px-3",
                active
                  ? "text-steel-50"
                  : "text-steel-400 hover:bg-white/[0.04] hover:text-steel-100",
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
              <Icon
                className={cn(
                  "relative size-5 shrink-0",
                  active && "text-ember-400",
                  isLocked && "opacity-60",
                )}
                aria-hidden
              />
              {!collapsed && (
                <span className="relative truncate">{label}</span>
              )}
              {isLocked && <LockBadge collapsed={collapsed} />}
            </Link>
          );
        })}
      </nav>

      {/* Primary action (signed out: create an account instead) */}
      {isLocked ? (
        <Link
          to="/sign-up"
          title={collapsed ? "Join free" : undefined}
          aria-label={collapsed ? "Join free" : undefined}
          className={cn(
            "btn-primary mt-6 h-12 text-[15px]",
            collapsed ? "mx-auto w-12 px-0" : "w-full px-4",
          )}
        >
          <UserPlus className="size-4 shrink-0" aria-hidden />
          {!collapsed && <span className="truncate">Join free</span>}
        </Link>
      ) : (
        <Link
          to={continueTo}
          title={collapsed ? (last ? `Continue: ${last.title}` : "Start practicing") : undefined}
          aria-label={
            collapsed
              ? last
                ? `Continue practicing ${last.title}`
                : "Start practicing"
              : undefined
          }
          className={cn(
            "btn-primary mt-6 h-12 text-[15px]",
            collapsed ? "mx-auto w-12 px-0" : "w-full px-4",
          )}
        >
          <Play className="size-4 shrink-0" fill="currentColor" strokeWidth={1.75} aria-hidden />
          {!collapsed && (
            <span className="truncate">{last ? "Continue practicing" : "Start practicing"}</span>
          )}
        </Link>
      )}
      {!collapsed && !isLocked && last && (
        <p className="mt-2 truncate px-1 text-center text-xs text-steel-400" title={last.title}>
          {last.title}
        </p>
      )}

      <div className="mt-auto space-y-3 pt-6">
        {!isLocked && <SuggestButton collapsed={collapsed} />}
        <ProfileCard collapsed={collapsed} />
      </div>
    </aside>
  );
}

/** Small lock on a nav item that needs an account. */
function LockBadge({ collapsed }: { collapsed: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid place-items-center text-steel-500",
        collapsed
          ? "absolute right-1.5 top-1.5 size-4 rounded-full bg-night ring-1 ring-white/[0.08]"
          : "ml-auto",
      )}
    >
      <Lock className={collapsed ? "size-2.5" : "size-3.5"} strokeWidth={2.25} />
    </span>
  );
}

/* ───────────────────────────── profile card ───────────────────────────── */

/** Slim "start free" strip at the top of app pages for signed-out visitors and guests. */
function GuestBanner() {
  const { isPending, isSignedIn } = useAuth();
  const location = useLocation();
  if (isPending || isSignedIn) return null;
  const next = `${location.pathname}${location.search}`;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <div className="glass flex items-center gap-3 rounded-xl px-3 py-2.5 sm:px-4">
        <span
          className="grid size-8 shrink-0 place-items-center rounded-full bg-ember-500/15 text-ember-400"
          aria-hidden
        >
          <Play className="size-3.5" fill="currentColor" strokeWidth={1.75} />
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-steel-100">
          Shadow movie scenes. Start free.
        </p>
        <Link
          to={signInPath(next)}
          className="hidden h-9 items-center rounded-md px-3 text-sm text-steel-300 transition-colors hover:text-steel-50 sm:inline-flex"
        >
          Sign in
        </Link>
        <Link
          to={`/sign-up?next=${encodeURIComponent(next)}`}
          className="btn-primary h-9 px-4 text-sm"
        >
          Join free
        </Link>
      </div>
    </div>
  );
}

/** Shown once the "Got a scene in mind?" card is closed: brings it back on the Scenes page. */
function SuggestButton({ collapsed }: { collapsed: boolean }) {
  const { dismissed, restore } = useSuggestCard();
  if (!dismissed) return null;
  return (
    <Link
      to="/scenes"
      state={{ [FOCUS_SUGGEST]: true }}
      onClick={restore}
      title={collapsed ? "Suggest a scene" : undefined}
      aria-label={collapsed ? "Suggest a scene" : undefined}
      className={cn("btn-primary h-11 text-sm", collapsed ? "mx-auto w-11 px-0" : "w-full px-4")}
    >
      <Lightbulb className="size-4 shrink-0" strokeWidth={2} aria-hidden />
      {!collapsed && <span className="truncate">Suggest a scene</span>}
    </Link>
  );
}

/**
 * Profile / guest menu: a glass panel that pops out to the right of the sidebar, anchored
 * at the card's "⋯" end (beside the avatar when collapsed). The sidebar only exists from
 * md up, so 240px + this panel always fits the viewport.
 */
const MENU_PANEL =
  "absolute z-dropdown w-[18.5rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-[20px] border border-white/[0.07] bg-night/85 p-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85),0_0_40px_-18px_theme(colors.ember.500/35%)] backdrop-blur-2xl";

/** Opening / closing: a short fade + scale from the corner nearest the trigger. */
const MENU_MOTION = {
  initial: { opacity: 0, y: 6, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: 4, scale: 0.98, transition: { duration: 0.12, ease: [0.65, 0, 0.35, 1] } },
} as const;

/**
 * Menu row: icon tile + label (+ optional secondary line). On hover/focus the row lifts a
 * touch, an ember line appears on its left edge and the icon picks up the accent.
 * `danger` swaps the accent for red (sign out only).
 */
function MenuRow({ icon, label, hint, danger = false }: { icon: ReactNode; label: string; hint?: string; danger?: boolean }) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-2 left-0 w-0.5 origin-center scale-y-0 rounded-full transition-transform duration-base group-hover:scale-y-100 group-focus-visible:scale-y-100",
          danger ? "bg-blood" : "bg-ember-500",
        )}
      />
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl border transition-colors duration-base [&_svg]:size-[18px]",
          danger
            ? "border-blood/15 bg-blood/[0.06] text-blood group-hover:border-blood/30 group-hover:bg-blood/10"
            : "border-white/[0.06] bg-white/[0.03] text-steel-300 group-hover:border-ember-500/30 group-hover:bg-ember-500/10 group-hover:text-ember-400 group-focus-visible:text-ember-400",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[15px] font-medium leading-tight", danger ? "text-blood" : "text-steel-100 group-hover:text-steel-50")}>{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-steel-500">{hint}</span>}
      </span>
    </>
  );
}
const menuRowCls =
  "group relative flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-[background-color,transform] duration-base hover:-translate-y-px hover:bg-white/[0.04] focus-visible:bg-white/[0.05] focus-visible:ring-offset-0 motion-reduce:hover:translate-y-0";

function ProfileCard({ collapsed }: { collapsed: boolean }) {
  const { user, isPending, isSignedIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const stats = useAsync(
    (signal) => (isSignedIn ? api.stats(signal) : Promise.resolve(null)),
    [isSignedIn],
  );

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
    return (
      <div
        className={cn("skeleton rounded-xl", collapsed ? "mx-auto size-11" : "h-[60px]")}
        aria-hidden
      />
    );
  }

  // Signed out or guest: a "Guest · Public preview" card in the profile's place;
  // its menu offers Sign in / Join free.
  if (!isSignedIn || !user) {
    const next = `${location.pathname}${location.search}`;
    return (
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Guest: sign in options"
          className={cn(
            "flex w-full items-center gap-3 rounded-xl text-left transition-colors duration-fast hover:bg-white/[0.04]",
            collapsed ? "justify-center p-1" : "p-2",
            open && "bg-white/[0.06]",
          )}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-steel-600 to-steel-800 text-steel-200">
            <User className="size-5" aria-hidden />
          </span>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-steel-50">
                  Guest
                </span>
                <span className="mt-0.5 block text-xs text-steel-400">Public preview</span>
              </span>
              <MoreHorizontal className="size-4 shrink-0 text-steel-400" aria-hidden />
            </>
          )}
        </button>
        <AnimatePresence>
          {open && (
            <motion.div
              role="menu"
              {...MENU_MOTION}
              className={cn(
                MENU_PANEL,
                collapsed ? "bottom-0 left-full ml-3 origin-bottom-left" : "bottom-full left-[calc(100%-2.75rem)] mb-2 origin-bottom-left",
              )}
            >
              <p className="px-2.5 pb-2 pt-1.5 text-xs text-steel-400">
                Sign in to keep streaks, favorites and duets.
              </p>
              <Link to={signInPath(next)} role="menuitem" className={menuRowCls}>
                <MenuRow icon={<LogIn />} label="Sign in" hint="Pick up where you left off" />
              </Link>
              <Link to={`/sign-up?next=${encodeURIComponent(next)}`} role="menuitem" className={menuRowCls}>
                <MenuRow icon={<User />} label="Join free" hint="Save your progress across devices" />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  const name = user.displayName || user.name;
  const streak = stats.status === "success" && stats.data ? stats.data.currentStreak : null;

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
        <UserAvatar imageUrl={user.avatarUrl} fallbackImageUrl={user.image} identifier={user.id} name={name} size={40} />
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
            aria-label={`Account: ${name}`}
            {...MENU_MOTION}
            className={cn(
              MENU_PANEL,
              collapsed ? "bottom-0 left-full ml-3 origin-bottom-left" : "bottom-full left-[calc(100%-2.75rem)] mb-2 origin-bottom-left",
            )}
          >
            {/* Identity card */}
            <div className="relative overflow-hidden rounded-2xl border border-white/[0.05] bg-gradient-to-b from-white/[0.04] to-transparent p-3.5">
              <div aria-hidden className="pointer-events-none absolute -right-10 -top-12 size-32 rounded-full bg-ember-500/[0.12] blur-2xl" />
              <div aria-hidden className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-ember-400/50 to-transparent" />
              <div className="relative flex items-center gap-3.5">
                <span className="relative shrink-0">
                  {/* slow-turning gradient ring */}
                  <span aria-hidden className="avatar-ring absolute -inset-[3px] rounded-full bg-[conic-gradient(from_0deg,theme(colors.ember.500),theme(colors.ember.300),transparent_55%,theme(colors.ember.600),theme(colors.ember.500))]" />
                  <span aria-hidden className="absolute -inset-px rounded-full bg-night" />
                  <UserAvatar imageUrl={user.avatarUrl} fallbackImageUrl={user.image} identifier={user.id} name={name} size={52} className="relative" />
                  <span className="absolute bottom-0 right-0 size-3 rounded-full bg-ember-500 ring-[2.5px] ring-night" title="Signed in">
                    <span className="sr-only">Signed in</span>
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold leading-tight text-steel-50">{name}</p>
                  <p className="mt-0.5 truncate text-[13px] text-steel-400">{user.email}</p>
                  {streak !== null && streak > 0 && (
                    <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-ember-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ember-400">
                      <Flame className="size-3" aria-hidden /> {streak} day streak
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-1.5">
              <Link to="/account" role="menuitem" className={menuRowCls}>
                <MenuRow icon={<Settings />} label="Account Settings" hint="Profile & preferences" />
              </Link>
            </div>

            <div className="mx-2 my-1.5 h-px bg-white/[0.06]" aria-hidden />

            <button
              type="button"
              role="menuitem"
              className={cn(menuRowCls, "hover:bg-blood/[0.07] focus-visible:bg-blood/[0.08]")}
              onClick={() => {
                setOpen(false);
                void signOutToLanding(navigate);
              }}
            >
              <MenuRow icon={<LogOut />} label="Sign out" danger />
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
  const { user, isSignedIn, isLocked } = useAuth();
  const profileTo = isSignedIn ? "/account" : signInPath(pathname);
  const tabs: {
    to: string;
    label: string;
    icon: ReactNode;
    active: boolean;
    ariaLabel?: string;
  }[] = [
    ...NAV.filter((n) => !n.admin).map(({ to, label, Icon, alsoActive }) => ({
      to: isLocked ? signInPath(to) : to,
      label,
      icon: isLocked ? (
        <span className="relative">
          <Icon className="size-[22px] opacity-60" aria-hidden />
          <LockBadge collapsed />
        </span>
      ) : (
        <Icon className="size-[22px]" aria-hidden />
      ),
      active:
        !isLocked &&
        (pathname === to ||
          pathname.startsWith(`${to}/`) ||
          !!alsoActive?.some((p) => pathname.startsWith(p))),
      ariaLabel: isLocked ? `${label} (sign in to unlock)` : undefined,
    })),
    {
      to: profileTo,
      label: isSignedIn ? "Profile" : "Sign in",
      icon:
        isSignedIn && user ? (
          <UserAvatar imageUrl={user.avatarUrl} fallbackImageUrl={user.image} identifier={user.id} name={user.displayName || user.name} size={24} />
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
          aria-label={t.ariaLabel}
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
