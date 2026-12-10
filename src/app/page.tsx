import { Hero } from "@/components/hero";
import { Intro } from "@/components/intro/intro";

export default function Home() {
  return (
    <main className="flex-1 bg-black">
      <Intro />
      <Hero />
    </main>
  );
}
