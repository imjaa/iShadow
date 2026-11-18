import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, Clapperboard, LogOut, Settings, Shield, Video } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { authClient, signInPath } from "@/lib/auth";
import { cn } from "@/lib/utils";

export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return src ? (
    <img src={src} alt="" className={cn("rounded-full object-cover", className)} referrerPolicy="no-referrer" />
  ) : (
    <span className={cn("grid place-items-center rounded-full bg-gradient-to-br from-ember-500 to-ember-700 font-semibold text-void", className)}>{initials || "?"}</span>
  );
}

/** Header auth control: Sign in / Sign up, or the avatar menu. */
export function UserMenu() {
  const { user, isPending, isSignedIn, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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

  if (isPending) return <span className="size-9 animate-pulse rounded-full bg-white/[0.06]" />;

  if (!isSignedIn || !user) {
    const next = `${location.pathname}${location.search}`;
    return (
      <div className="flex items-center gap-1.5">
        <Link to={signInPath(next)} className={cn(buttonVariants({ variant: "ghost" }), "h-9 rounded-lg")}>
          Sign in
        </Link>
        <Link to={`/sign-up?next=${encodeURIComponent(next)}`} className={cn(buttonVariants(), "hidden h-9 rounded-lg sm:inline-flex")}>
          Sign up
        </Link>
      </div>
    );
  }

  const name = user.displayName || user.name;
  const item = "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-steel-200 transition-colors hover:bg-white/[0.06] hover:text-steel-50";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="rounded-full ring-2 ring-transparent transition hover:ring-ember-500/40 focus-visible:ring-ember-400"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar name={name} src={user.avatarUrl || user.image} className="size-9 text-sm" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-white/[0.08] bg-iron/95 p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,.9)] backdrop-blur-xl"
          >
            <div className="border-b border-white/[0.06] px-2.5 pb-2.5 pt-1.5">
              <p className="truncate text-sm font-semibold text-steel-50">{name}</p>
              <p className="truncate text-xs text-steel-500">{user.email}</p>
            </div>
            <div className="py-1">
              <Link to="/scenes" className={item} role="menuitem">
                <Clapperboard className="size-4" /> Scenes
              </Link>
              <Link to="/me/progress" className={item} role="menuitem">
                <BarChart3 className="size-4" /> My progress
              </Link>
              <Link to="/me/recordings" className={item} role="menuitem">
                <Video className="size-4" /> My recordings
              </Link>
              <Link to="/account" className={item} role="menuitem">
                <Settings className="size-4" /> Account
              </Link>
              {isAdmin && (
                <Link to="/admin/scenes" className={item} role="menuitem">
                  <Shield className="size-4" /> Manage scenes
                </Link>
              )}
            </div>
            <button
              type="button"
              role="menuitem"
              className={cn(item, "w-full border-t border-white/[0.06] pt-2.5")}
              onClick={async () => {
                await authClient.signOut();
                navigate("/scenes");
              }}
            >
              <LogOut className="size-4" /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Simple top bar for account pages. */
export function AppHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="border-b border-white/[0.06]">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        {children}
        <div className="ml-auto">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
