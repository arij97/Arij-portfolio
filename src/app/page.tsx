import { SquareAssistant } from "@/components/assistant/square-assistant";
import { Hero } from "@/components/hero";
import { Intro } from "@/components/intro/intro";
import { WorkSection } from "@/components/work/work-section";

export default function Home() {
  return (
    <main className="flex-1 bg-black">
      <Intro />
      <Hero />
      <WorkSection />
      <SquareAssistant />
    </main>
  );
}
