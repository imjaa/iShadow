import { useRef } from "react";
import { FabricBackdrop, Features, FinalCta, Hero, HowItWorks, LandingNav, SiteFooter, Soundstage } from "@/components/landing/Sections";
import { ScrollSection, useSectionPaging } from "@/components/landing/SectionPager";
import { PageMeta } from "@/components/PageMeta";

/**
 * Three full-screen sections: 1. Hero  2. How it works  3. Features + final CTA + footer.
 * Desktop: wheel/keys glide between sections (useSectionPaging). Phones: native
 * scrolling with gentle snap. Each section's content is tied to scroll position, so
 * the outgoing one lifts and fades while the incoming one rises into place.
 */
export function LandingPage() {
  const scroller = useRef<HTMLDivElement>(null);
  useSectionPaging(scroller);

  return (
    <div
      ref={scroller}
      className="relative h-dvh snap-y snap-proximity overflow-y-auto overflow-x-hidden overscroll-y-contain text-steel-300 lg:snap-none"
    >
      <PageMeta
        title="iShadow: Shadow movie scenes, master spoken English"
        description="Pick a famous scene, speak along with word-by-word karaoke subtitles, and record your own TikTok-style duet in seconds. Free, no signup."
      />
      <LandingNav />
      <main>
        <ScrollSection containerRef={scroller} enter={false} className="snap-start">
          <Hero />
        </ScrollSection>
        <ScrollSection containerRef={scroller} className="snap-start">
          <FabricBackdrop>
            <div className="flex flex-1 flex-col justify-center">
              <HowItWorks />
            </div>
          </FabricBackdrop>
        </ScrollSection>
        <ScrollSection containerRef={scroller} exit={false} className="snap-start">
          <Soundstage>
            <div className="flex flex-1 flex-col justify-center">
              <Features />
              <FinalCta />
            </div>
            <SiteFooter />
          </Soundstage>
        </ScrollSection>
      </main>
    </div>
  );
}
