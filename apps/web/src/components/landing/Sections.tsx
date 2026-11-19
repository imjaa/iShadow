import type { CSSProperties } from "react";
import { Link } from "react-router";
import { Columns2, Gauge, Music, Play, Repeat } from "lucide-react";
import { Logo } from "@/components/Logo";
import { DEMO_PATH, SCENES_PATH } from "@/lib/routes";
import { Artwork } from "./Artwork";
import { Embers } from "./Embers";
import { ProductMockup } from "./ProductMockup";
import { Walkthrough } from "./Walkthrough";

const delay = (s: number) => ({ "--delay": `${s}s` }) as CSSProperties;

export function LandingNav() {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <nav className="mx-auto flex h-20 max-w-page items-center justify-between px-5 sm:px-8" aria-label="Main">
        <Logo className="text-3xl" />
        <div className="flex items-center gap-6 sm:gap-8">
          <a href="#how-it-works" className="hidden min-h-10 items-center text-sm font-medium text-steel-300 sm:inline-flex transition-colors hover:text-steel-50">
            How it works
          </a>
          <Link to={SCENES_PATH} className="btn-primary h-10 px-5 text-sm">
            Get started
          </Link>
        </div>
      </nav>
    </header>
  );
}

export function Hero() {
  return (
    <section className="relative flex flex-1 flex-col justify-center overflow-hidden pt-28 sm:pt-32 lg:pt-36">
      {/* backdrop art, faded into the page on the left and bottom */}
      <div className="pointer-events-none absolute inset-0">
        <Artwork name="ishadow-castle-background" priority className="absolute inset-0 size-full opacity-60 lg:opacity-100" position="58% 40%" />
        {/* keep the headline readable over the sky, then fade into the page */}
        <div className="absolute inset-0 bg-gradient-to-r from-void via-void/75 to-void/20 lg:from-void/95 lg:via-void/55 lg:to-void/10" />
        <Embers className="absolute inset-0 size-full" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-void to-transparent" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-void/80 to-transparent" />
      </div>

      <div className="relative mx-auto grid w-full max-w-page grid-cols-1 items-center gap-14 px-5 pb-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-16">
        <div className="min-w-0">
          <p className="eyebrow anim-fade-up">Speak English like the screen</p>
          <h1 className="display anim-fade-up mt-3 text-[clamp(2.75rem,10.5vw,4.5rem)] lg:text-[clamp(4.25rem,6.6vw,5.5rem)]" style={delay(0.08)}>
            <span className="block whitespace-nowrap">Shadow the scene.</span>
            <span className="block whitespace-nowrap text-ember-500">Own the accent.</span>
          </h1>
          <p className="anim-fade-up mt-6 max-w-[30rem] text-lg leading-relaxed text-steel-300 sm:text-xl" style={delay(0.16)}>
            Pick a famous scene, speak along with word-by-word subtitles, and record your own duet in seconds.
          </p>
          <div className="anim-fade-up mt-9 flex flex-wrap gap-4" style={delay(0.24)}>
            <Link to={SCENES_PATH} className="btn-primary h-14 px-8 text-[17px]">
              Get started, it's free
            </Link>
            <Link to={DEMO_PATH} className="btn-outline h-14 px-7 text-[17px]">
              <Play className="size-4" fill="currentColor" strokeWidth={1.75} /> Watch demo
            </Link>
          </div>
        </div>

        <div className="anim-fade-up min-w-0" style={delay(0.3)}>
          <ProductMockup />
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-page scroll-mt-8 px-5 py-10 sm:px-8 sm:py-14" aria-labelledby="how-title">
      <div className="mb-10 flex items-center gap-6">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-rune" />
        <h2 id="how-title" className="display text-5xl sm:text-6xl">
          How it works
        </h2>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-rune" />
      </div>
      <Walkthrough />
    </section>
  );
}

const FEATURES = [
  { title: "Word-by-word karaoke", body: "Every word lights up exactly as it's spoken.", Icon: Music },
  { title: "Loop any line", body: "Repeat a line with a pause so you can say it back.", Icon: Repeat },
  { title: "0.5× to 1× speed", body: "Slow scenes down without losing the voice.", Icon: Gauge },
  { title: "Duet recording", body: "Split-screen or picture-in-picture, subtitles burned in.", Icon: Columns2 },
];

export function Features() {
  return (
    <section className="mx-auto max-w-page px-5 py-8 sm:px-8 sm:py-12" aria-label="Features">
      <ul className="grid gap-4 md:grid-cols-2 md:gap-5">
        {FEATURES.map(({ title, body, Icon }) => (
          <li key={title} className="glass-card flex items-center gap-6 px-7 py-7 transition-colors hover:border-ember-500/30">
            <Icon className="size-12 shrink-0 text-ember-500" strokeWidth={1.6} aria-hidden />
            <div>
              <h3 className="text-xl font-semibold text-steel-50">{title}</h3>
              <p className="mt-1 text-steel-400">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="mx-auto max-w-page px-5 py-14 sm:px-8 sm:py-20" aria-labelledby="cta-title">
      <div className="relative overflow-hidden rounded-2xl border border-ember-500/50 shadow-[0_0_60px_-10px_theme(colors.ember.500/35%),inset_0_0_40px_-10px_theme(colors.ember.500/25%)]">
        <Artwork name="ishadow-first-scene-cta-background" className="absolute inset-0 size-full" position="50% 58%" sizes="(min-width: 1200px) 1136px, 100vw" />
        {/* darken the center for the headline; the braziers at the edges stay bright */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,theme(colors.void/78%)_0%,theme(colors.void/45%)_55%,theme(colors.void/10%)_100%)]" />
        <Embers className="absolute inset-0 size-full" count={14} />
        <div className="relative flex flex-col items-center px-6 py-14 text-center sm:py-16">
          <h2 id="cta-title" className="display text-[2.6rem] sm:text-6xl">
            Your first scene is waiting.
          </h2>
          <p className="mt-3 text-lg text-steel-200 sm:text-xl">No signup needed. Just press play.</p>
          <Link to={SCENES_PATH} className="btn-primary mt-8 h-14 px-14 text-[17px]">
            Get started
          </Link>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-6 border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-page flex-col items-center gap-4 px-5 py-8 text-sm text-steel-400 sm:flex-row sm:justify-between sm:px-8">
        <Logo />
        <p>© {new Date().getFullYear()} iShadow</p>
        <nav className="flex items-center gap-2" aria-label="Legal">
          <Link to="/privacy" className="inline-flex min-h-6 items-center hover:text-steel-200">
            Privacy
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/terms" className="inline-flex min-h-6 items-center hover:text-steel-200">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
