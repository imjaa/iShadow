import { Features, FinalCta, Hero, HowItWorks, LandingNav, SiteFooter } from "@/components/landing/Sections";
import { PageMeta } from "@/components/PageMeta";

export function LandingPage() {
  return (
    <div className="text-steel-300">
      <PageMeta
        title="ShadowSpeak: Shadow movie scenes, master spoken English"
        description="Pick a famous scene, speak along with word-by-word karaoke subtitles, and record your own TikTok-style duet in seconds. Free, no signup."
      />
      <LandingNav />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
