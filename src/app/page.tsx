import { HeroPlaceholder } from "@/components/hero-placeholder";
import { Intro } from "@/components/intro/intro";

export default function Home() {
  return (
    <main className="flex-1 bg-black">
      <Intro />
      <HeroPlaceholder />
    </main>
  );
}
