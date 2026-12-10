import { Approach } from "@/components/approach/approach";
import { Skills } from "@/components/skills/skills";
import { SquareAssistant } from "@/components/assistant/square-assistant";
import { Hero } from "@/components/hero";
import { Intro } from "@/components/intro/intro";
import { LogoStrip } from "@/components/logos/logo-strip";
import { Recommendations } from "@/components/recommendations/recommendations";
import { CursorTrail } from "@/components/pixel-field/cursor-trail";
import { WorkSection } from "@/components/work/work-section";

export default function Home() {
  return (
    <main className="flex-1 bg-black">
      <Intro />
      <Hero />
      <LogoStrip />
      <WorkSection />
      <Recommendations />
      <Approach />
      <Skills />
      <SquareAssistant />
      <CursorTrail />
    </main>
  );
}
