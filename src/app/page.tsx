import { SquareAssistant } from "@/components/assistant/square-assistant";
import { Hero } from "@/components/hero";
import { Intro } from "@/components/intro/intro";
import { CursorTrail } from "@/components/pixel-field/cursor-trail";
import { WorkSection } from "@/components/work/work-section";

export default function Home() {
  return (
    <main className="flex-1 bg-black">
      <Intro />
      <Hero />
      <WorkSection />
      <SquareAssistant />
      <CursorTrail />
    </main>
  );
}
