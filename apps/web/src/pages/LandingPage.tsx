import { useRef } from "react";
import { FabricBackdrop, Features, FinalCta, Hero, HowItWorks, LandingNav, SiteFooter, Soundstage } from "@/components/landing/Sections";
import { ScrollSection, useSmoothAnchors } from "@/components/landing/SectionPager";
import { PageMeta } from "@/components/PageMeta";

/**
 * Three sections: 1. Hero  2. How it works  3. Features + final CTA + footer.
 * Every section takes its content height with one shared vertical rhythm,
 * so there are no empty screen-height gaps between them.
 * Scrolling is free and native (no paging or snapping). Each section's content eases
 * in gently with scroll position; the nav's in-page link glides to its section.
 */
export function LandingPage() {
  const scroller = useRef<HTMLDivElement>(null);
  useSmoothAnchors(scroller);

  return (
    <div
      ref={scroller}
      className="relative h-dvh overflow-y-auto overflow-x-hidden overscroll-y-contain text-steel-300"
    >
      <PageMeta
        title="iShadow: Shadow movie scenes, master spoken English"
        description="Pick a famous scene, speak along with word-by-word karaoke subtitles, and record your own TikTok-style duet in seconds. Free, no signup."
      />
      <LandingNav />
      <main>
        <ScrollSection containerRef={scroller} enter={false}>
          <Hero />
        </ScrollSection>
        <ScrollSection containerRef={scroller}>
          <FabricBackdrop>
            <HowItWorks />
          </FabricBackdrop>
        </ScrollSection>
        <ScrollSection containerRef={scroller} exit={false}>
          <Soundstage>
            <Features />
            <FinalCta />
            <SiteFooter />
          </Soundstage>
        </ScrollSection>
      </main>
    </div>
  );
}
