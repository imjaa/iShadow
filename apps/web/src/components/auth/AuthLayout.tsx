import { motion } from "framer-motion";
import { Clapperboard, Flame, Repeat } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { LogoMark } from "@/components/Logo";
import { PageMeta } from "@/components/PageMeta";

const HIGHLIGHTS = [
  { title: "Shadow real scenes", body: "Iconic dialogue with word-by-word karaoke subtitles.", Icon: Clapperboard },
  { title: "Drill the hard lines", body: "Loop any line and slow it down, pitch intact.", Icon: Repeat },
  { title: "Keep a daily streak", body: "Every scene counts. Watch your fluency add up.", Icon: Flame },
];

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Auth screens: a split layout. On large screens a brand panel (ember glow, pitch and
 * highlights) sits on the left; the form panel on the right holds the logo, the
 * `footer` link (e.g. "Already have an account? Sign in") in its top bar, the form,
 * and a small legal footer. Below `lg` only the form panel shows.
 */
export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-dvh gap-[0.8rem] bg-void p-0 sm:p-[0.8rem] lg:h-dvh">
      <PageMeta title={`${title} · iShadow`} />

      {/* Brand panel */}
      <aside className="relative hidden flex-1 overflow-hidden rounded-2xl border border-white/[0.05] bg-night lg:flex lg:items-center lg:justify-center">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_100%_45%_at_25%_0%,theme(colors.ember.600/40%)_0%,theme(colors.ember.700/20%)_50%,transparent_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_80%_0%,theme(colors.ember.500/12%)_0%,transparent_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-void/60 to-transparent" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="relative w-full max-w-[480px] px-8"
        >
          <LogoMark className="h-9" />
          <h2 className="mt-5 font-display text-5xl leading-[0.95] tracking-display text-steel-50">
            Stop studying English.
            <span className="block text-ember-500">Start acting it.</span>
          </h2>
          <p className="mt-3 text-[15px] text-steel-400">iShadow is a speech shadowing coach built on real movie and TV scenes.</p>

          <ul className="mt-8 space-y-5">
            {HIGHLIGHTS.map(({ title: t, body, Icon }) => (
              <li key={t} className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full border border-ember-500/15 bg-ember-500/10">
                  <Icon className="size-[18px] text-ember-400" strokeWidth={1.8} aria-hidden />
                </span>
                <div className="pt-0.5">
                  <p className="text-sm font-semibold text-steel-50">{t}</p>
                  <p className="mt-0.5 text-sm text-steel-400">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </motion.div>
      </aside>

      {/* Form panel */}
      <section className="flex w-full flex-col bg-night sm:rounded-2xl sm:border sm:border-white/[0.06] lg:w-[460px] lg:shrink-0 lg:overflow-y-auto xl:w-[500px]">
        <header className="flex items-center justify-between gap-4 px-6 pt-6">
          <Link to="/" aria-label="iShadow home" className="rounded-md">
            <LogoMark className="h-8" />
          </Link>
          {footer && <div className="text-right text-xs text-steel-400 [&_a]:font-semibold">{footer}</div>}
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease }}
            className="w-full max-w-[360px]"
          >
            <div className="text-center">
              <h1 className="font-display text-4xl leading-none tracking-display text-steel-50">{title}</h1>
              {subtitle && <p className="mt-2 text-sm leading-relaxed text-steel-400">{subtitle}</p>}
            </div>
            <div className="mt-7">{children}</div>
          </motion.div>
        </main>

        <footer className="flex items-center justify-between gap-4 px-6 pb-5 text-xs text-steel-500">
          <span>© {new Date().getFullYear()} iShadow</span>
          <nav className="flex gap-4" aria-label="Legal">
            <Link to="/" className="hover:text-steel-300">Home</Link>
            <Link to="/privacy" className="hover:text-steel-300">Privacy</Link>
            <Link to="/terms" className="hover:text-steel-300">Terms</Link>
          </nav>
        </footer>
      </section>
    </div>
  );
}
