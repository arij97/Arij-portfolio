import { About } from "@/components/about/about";
import { Approach } from "@/components/approach/approach";
import { Skills } from "@/components/skills/skills";
import { Contact } from "@/components/contact/contact";
import { SiteFooter } from "@/components/contact/site-footer";
import { SquareAssistant } from "@/components/assistant/square-assistant";
import { Hero } from "@/components/hero";
import { Intro } from "@/components/intro/intro";
import { LogoStrip } from "@/components/logos/logo-strip";
import { Recommendations } from "@/components/recommendations/recommendations";
import { CursorTrail } from "@/components/pixel-field/cursor-trail";
import { WorkSection } from "@/components/work/work-section";

export default function Home() {
  return (
    <>
      <main className="flex-1 bg-background">
        <Intro />
        <Hero />
        <LogoStrip />
        <WorkSection />
        <Recommendations />
        <Approach />
        <Skills />
        <About />
        <Contact />
        <SquareAssistant />
        <CursorTrail />
      </main>
      {/* Outside main, so it's the page's footer landmark */}
      <SiteFooter />
    </>
  );
}
