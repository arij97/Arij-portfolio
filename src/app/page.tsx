"use client";

// TEMPORARY (plan Task 3): renders only the intro scene for a visual check.
// Task 5 replaces this with <Intro /> and the hero.
import dynamic from "next/dynamic";

const TriangleLed = dynamic(() => import("@/components/intro/triangle-led"), { ssr: false });

export default function Home() {
  return (
    <main className="relative h-svh flex-1 bg-background">
      <div className="absolute inset-0">
        <TriangleLed />
      </div>
    </main>
  );
}
