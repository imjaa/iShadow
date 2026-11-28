import type { CSSProperties } from "react";
import { Link } from "react-router";
import { ArrowRight, Clapperboard, Columns2, Gauge, Music, Play, Repeat } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useStartPath } from "@/hooks/useStartPath";
import { DEMO_PATH } from "@/lib/routes";
import { Artwork } from "./Artwork";
import { Embers } from "./Embers";
import { ProductMockup } from "./ProductMockup";
import { Walkthrough } from "./Walkthrough";

const delay = (s: number) => ({ "--delay": `${s}s` }) as CSSProperties;

export function LandingNav() {
  const startPath = useStartPath(); // signed in → scenes, otherwise sign in first
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <nav className="mx-auto flex h-20 max-w-page xl:max-w-[60%] items-center justify-between px-5 sm:px-8 xl:px-0" aria-label="Main">
        <Logo className="text-3xl" />
        <div className="flex items-center gap-6 sm:gap-8">
          <a href="#how-it-works" className="hidden min-h-10 items-center text-sm font-medium text-steel-300 sm:inline-flex transition-colors hover:text-steel-50">
            How it works
          </a>
          <Link to={startPath} className="btn-primary h-10 px-5 text-sm">
            Get started
          </Link>
        </div>
      </nav>
    </header>
  );
}

export function Hero() {
  const startPath = useStartPath(); // signed in → scenes, otherwise sign in first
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

      <div className="relative mx-auto grid w-full max-w-page xl:max-w-[60%] grid-cols-1 items-center gap-14 px-5 pb-16 sm:px-8 xl:px-0 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-20">
        <div className="min-w-0">
          <p className="eyebrow anim-fade-up">Speak English like the screen</p>
          <h1 className="display anim-fade-up mt-3 text-[clamp(2.75rem,10.5vw,4.5rem)] lg:text-[clamp(4.25rem,6.6vw,5.5rem)] xl:text-[clamp(3.25rem,4.1vw,5.5rem)]" style={delay(0.08)}>
            <span className="block text-balance">Stop studying English.</span>
            <span className="block whitespace-nowrap text-ember-500">Start acting it.</span>
          </h1>
          <p className="anim-fade-up mt-6 max-w-[30rem] text-lg leading-relaxed text-steel-300 sm:text-xl" style={delay(0.16)}>
            Pick an iconic scene, match the actor’s cadence with real-time karaoke subtitles, and record your duet in seconds.
          </p>
          <div className="anim-fade-up mt-9 flex flex-wrap gap-4" style={delay(0.24)}>
            {/* CTA wrapper: positions the "It's Free" tag over the button's top-right edge.
                The tag is decorative (pointer-events-none) so the whole button stays clickable. */}
            <div className="relative">
              <Link to={startPath} className="btn-primary h-14 px-8 text-[17px]">
                Let&apos;s Practice <ArrowRight className="size-5" strokeWidth={2.25} aria-hidden />
                <span className="sr-only">, it&apos;s free</span>
              </Link>
              <span
                aria-hidden
                className="pointer-events-none absolute -right-3 -top-4 z-10 -rotate-[8deg] rounded-md bg-green-600 px-2 py-0.5 text-sm font-bold text-white shadow-[0_6px_16px_-4px_theme(colors.void/70%)] sm:-right-5"
              >
                It&apos;s Free
                {/* little "pop" marks */}
                <svg viewBox="0 0 24 24" className="absolute -right-3 -top-3 size-5 rotate-[8deg] text-ember-400" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M6 3l1.5 5M14 5l-4 4M18 13l-6-1" />
                </svg>
              </span>
            </div>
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

/** Section opener: eyebrow + one supporting line + big title between two rules. */
function SectionHeading({ id, eyebrow, lead, title }: { id: string; eyebrow: string; lead: string; title: string }) {
  return (
    <>
      <div className="mx-auto mb-8 max-w-3xl text-center">
        <p className="eyebrow">{eyebrow}</p>
        <p className="mt-2 text-steel-300">{lead}</p>
      </div>
      <div className="mb-10 flex items-center gap-6">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-rune" />
        <h2 id={id} className="display text-5xl sm:text-6xl">
          {title}
        </h2>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-rune" />
      </div>
    </>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-page xl:max-w-[60%] scroll-mt-8 px-5 py-16 sm:px-8 xl:px-0 sm:py-20" aria-labelledby="how-title">
      <SectionHeading
        id="how-title"
        eyebrow="The secret of polyglots & actors: speech shadowing"
        lead="Shadowing trains your ear and your voice at the same time, building a natural speech rhythm without translating in your head."
        title="How it works"
      />
      <Walkthrough />
    </section>
  );
}

const FEATURES = [
  { title: "Word-by-word speech tracking", body: "See the rhythm of connected speech and micro-pauses in real time.", Icon: Music },
  { title: "Targeted muscle-memory loops", body: "Drill tough lines on repeat, with an automatic pause to echo the actor back.", Icon: Repeat },
  { title: "Pitch-perfect slowdown (0.5×–1×)", body: "Slow rapid dialogue down without the chipmunk effect, so you can master it.", Icon: Gauge },
  { title: "Video proof of your progress", body: "Compare your mouth shape, timing and expression with the actor’s, then export for TikTok or Reels.", Icon: Columns2 },
];

export function Features() {
  return (
    <section className="mx-auto max-w-page xl:max-w-[60%] px-5 pb-8 pt-16 sm:px-8 xl:px-0 sm:pb-10 sm:pt-20" aria-labelledby="features-title">
      <SectionHeading
        id="features-title"
        eyebrow="Built for real spoken English"
        lead="Every tool is designed around one goal: hearing the rhythm of real dialogue and saying it back with confidence."
        title="What you get"
      />
      <ul className="grid gap-4 md:grid-cols-2 md:gap-5">
        {FEATURES.map(({ title, body, Icon }) => (
          <li
            key={title}
            className="glass-card flex items-center gap-6 px-7 py-7 transition-[border-color,box-shadow] duration-base hover:border-ember-500/40 hover:shadow-[0_0_30px_-10px_theme(colors.ember.500/20%)]"
          >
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

/** Shows in the scene catalog (keep in sync with the seed). */
const CATALOG_SHOWS = ["Vikings", "Game of Thrones", "Snowfall"];

export function FinalCta() {
  const startPath = useStartPath(); // signed in → scenes, otherwise sign in first
  return (
    <section className="relative isolate w-full overflow-hidden pb-20 pt-12 sm:pb-24 sm:pt-16" aria-labelledby="cta-title">
      {/* Stage horizon: a glowing curved floor line casting warm light upward. Full-bleed,
          fading out at the bottom so it melts into the footer instead of stopping in a line. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black_72%,transparent_100%)]">
        <div className="absolute bottom-0 left-1/2 h-72 w-[130%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_bottom,theme(colors.ember.500/30%)_0%,theme(colors.ember.600/10%)_40%,transparent_70%)]" />
        <div className="absolute -bottom-36 left-1/2 h-64 w-[140%] -translate-x-1/2 rounded-[50%] border-t border-ember-400/60 shadow-[0_-10px_50px_-8px_theme(colors.ember.500/55%),inset_0_12px_40px_-12px_theme(colors.ember.400/40%)]" />
        <Embers className="absolute inset-x-0 bottom-0 h-full w-full opacity-70" count={12} />
      </div>

      <div className="relative mx-auto flex max-w-page xl:max-w-[60%] flex-col items-center px-5 text-center sm:px-8 xl:px-0">
        <p className="inline-flex items-center gap-2 rounded-full border border-glass bg-white/[0.04] px-3.5 py-1.5 text-sm text-steel-200 backdrop-blur">
          <Clapperboard className="size-4 text-ember-400" aria-hidden />
          <span>
            <span className="sr-only">Scenes from </span>
            {CATALOG_SHOWS.join(" · ")}
          </span>
        </p>
        <h2 id="cta-title" className="display mt-6 text-[2.6rem] sm:text-6xl">
          Take the stage. No subscription needed.
        </h2>
        <p className="mt-3 max-w-2xl text-lg text-steel-200 sm:text-xl">
          Pick a scene from Vikings, Game of Thrones or Snowfall and speak your first line in under 30 seconds.
        </p>
        <Link to={startPath} className="btn-primary mt-9 h-14 px-14 text-[17px]">
          Choose a scene
        </Link>
        <p className="mt-3 text-sm text-steel-300">100% free · Runs in your browser</p>
      </div>
    </section>
  );
}

/**
 * Backdrop for How it works: dark woven fabric with soft curtain folds and a warm
 * stage wash from above, vignetted so it fades into the sections around it. Pure CSS.
 */
export function FabricBackdrop({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 flex-col">
      {/* Two nested masks multiply: the outer fades the fabric to nothing well before the
          top and bottom edges (no visible seam against the neighbouring sections), the
          inner softens the left and right sides. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent_0%,black_18%,black_82%,transparent_100%)]"
      >
        <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_75%_100%_at_50%_50%,black_40%,transparent_100%)]">
          <div className="fabric-folds absolute inset-0" />
          <div className="fabric-weave absolute inset-0" />
          {/* Warm stage wash: an oval glow that reaches transparent inside its own radius,
              so it has no edge anywhere (a top-anchored gradient left a hard line). */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_40%_at_50%_32%,theme(colors.ember.500/9%)_0%,theme(colors.ember.500/4%)_45%,transparent_100%)]" />
        </div>
      </div>
      {children}
    </div>
  );
}

/**
 * Backdrop for the closing section ("cinema soundstage"): a wide ember spotlight
 * behind the features and a faint micro-dot acoustic panel pattern. Pure CSS.
 */
export function Soundstage({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 flex-col">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-[8%] h-[38rem] w-[60rem] max-w-[140%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,theme(colors.ember.500/12%)_0%,theme(colors.ember.600/5%)_45%,transparent_70%)] blur-2xl" />
        <div className="absolute inset-0 bg-[radial-gradient(theme(colors.white/7%)_1px,transparent_1.5px)] bg-[length:24px_24px] [mask-image:radial-gradient(ellipse_at_50%_35%,black_0%,transparent_75%)]" />
      </div>
      {children}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-6 border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-page xl:max-w-[60%] flex-col items-center gap-4 px-5 py-8 text-sm text-steel-400 sm:flex-row sm:justify-between sm:px-8 xl:px-0">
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
