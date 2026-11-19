import { Features, FinalCta, Hero, HowItWorks, LandingNav, SiteFooter } from "@/components/landing/Sections";
import { PageMeta } from "@/components/PageMeta";

/**
 * Three full-screen panels that snap as you scroll:
 *   1. Hero   2. How it works   3. Features + final CTA + footer.
 * Snapping is "mandatory" on large screens and "proximity" on small ones, where a
 * panel can be taller than the screen and must scroll freely.
 */
const PANEL = "relative flex min-h-dvh snap-start flex-col";

export function LandingPage() {
  return (
    <div className="relative h-dvh snap-y snap-proximity overflow-y-auto overscroll-y-contain scroll-smooth text-steel-300 lg:snap-mandatory motion-reduce:scroll-auto">
      <PageMeta
        title="iShadow: Shadow movie scenes, master spoken English"
        description="Pick a famous scene, speak along with word-by-word karaoke subtitles, and record your own TikTok-style duet in seconds. Free, no signup."
      />
      <LandingNav />
      <main>
        <div className={PANEL}>
          <Hero />
        </div>
        <div className={`${PANEL} justify-center`}>
          <HowItWorks />
        </div>
        <div className={PANEL}>
          <div className="flex flex-1 flex-col justify-center">
            <Features />
            <FinalCta />
          </div>
          <SiteFooter />
        </div>
      </main>
    </div>
  );
}
