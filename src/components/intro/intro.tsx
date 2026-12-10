"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IntroFallback } from "./intro-fallback";
import { useIntroMode } from "./intro-state";
import { INTRO_DURATION } from "./timeline";

// The WebGPU scene only runs in the browser.
const TriangleLed = dynamic(() => import("./triangle-led"), { ssr: false });

/** CSS fade timings, matching the timeline (seconds). */
const fade = (delay: number, duration: number) =>
  ({ "--intro-delay": `${delay}s`, "--intro-duration": `${duration}s` }) as CSSProperties;

/**
 * Top of the home page. The name, title and hint fade in with CSS from first paint,
 * so they appear on time even if the 3D scene loads slowly. In "end" and "fallback"
 * modes (`intro-done`), everything shows at once.
 */
export function Intro() {
  const { mode, skip, fail } = useIntroMode();
  const [finished, setFinished] = useState(false);
  const playing = mode === "play" && !finished;
  const done = mode === "end" || mode === "fallback";

  // Hide the skip button once the sequence has run.
  useEffect(() => {
    if (mode !== "play") return;
    const id = window.setTimeout(() => setFinished(true), (INTRO_DURATION + 0.4) * 1000);
    return () => window.clearTimeout(id);
  }, [mode]);

  // Esc skips while the intro plays.
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, skip]);

  return (
    <section
      aria-label="Introduction"
      className={cn("relative min-h-svh overflow-hidden bg-black text-foreground", done && "intro-done")}
      onClick={playing ? skip : undefined}
    >
      <div className="absolute inset-0">
        {mode === "fallback" ? <IntroFallback /> : <TriangleLed onError={fail} />}
      </div>

      <div className="pointer-events-none absolute inset-x-4 top-[66svh] flex flex-col items-center gap-3 text-center">
        <h1
          className="intro-fade font-display text-4xl leading-none font-extrabold tracking-tight uppercase [font-stretch:75%] sm:text-6xl"
          style={fade(2.0, 0.6)}
        >
          Arij Ben Hammadi
        </h1>
        <p
          className="intro-fade font-mono text-xs tracking-[0.25em] text-muted-foreground uppercase"
          style={fade(2.15, 0.6)}
        >
          Senior UX Designer
        </p>
      </div>

      <p
        className="intro-fade pointer-events-none absolute inset-x-0 bottom-8 text-center font-mono text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
        style={fade(INTRO_DURATION, 0.4)}
      >
        Scroll
      </p>

      {playing && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-4 bottom-6 font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase"
          onClick={(e) => {
            e.stopPropagation();
            skip();
          }}
        >
          Skip intro
        </Button>
      )}
    </section>
  );
}
