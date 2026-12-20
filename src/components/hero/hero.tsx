"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { startGlasses } from "./glasses-scene";
import { Headline } from "./headline";
import { COPY, NAME, ROLE, SENTENCE, SITTING } from "./hero-data";
import { ScrollCue } from "./scroll-cue";

/**
 * Hero: from blur to focus, through your own eyes. A bright room, badly out of focus, and a pair of fine wire
 * glasses held at arm's length: only what's inside the lenses is sharp (Arij's face first). The mouse moves them.
 * Scrolling slides them over the work, then onto your face: the room comes into focus, with Arij sitting among
 * her projects, and "From blur to focus." is written letter by letter beside her (headline.tsx), above her own words. The section stays in place for about three screens of ordinary
 * scrolling (three.js: glasses-scene.ts; what's in it: glasses-model.ts; positions: glasses-path.ts).
 *
 * Fixed light colours in both themes. The scene is decorative; the words are real text, there for screen readers
 * from the start. Keyboard: the cue is a button that goes to the sharp room. Nothing moves by itself.
 * While the 3D loads: Arij's picture, blurred, where she will be. Reduced motion: one screen, already sharp, with the words. No WebGL or no scripting: Arij's picture and the words.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(false);
  const [run, setRun] = useState(0); // one more each time the 3D has to start again

  useEffect(() => {
    const abort = new AbortController();
    let stop = () => {};
    const parts = {
      section: section.current!,
      canvas: canvas.current!,
      words: words.current!,
      start: start.current!,
    };
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    startGlasses(parts, reduced, abort.signal, () => setRun((r) => r + 1))
      .then((s) => {
        if (abort.signal.aborted) s();
        else stop = s;
      })
      .catch((e: unknown) => {
        if (abort.signal.aborted) return;
        console.warn("Hero: no 3D here, showing the still version.", e);
        setStill(true);
        window.dispatchEvent(new Event("hero-written"));
      });
    return () => {
      abort.abort();
      stop();
    };
  }, [run]);

  return (
    <section
      ref={section}
      id="hero"
      tabIndex={-1}
      aria-label="Hero"
      data-still={still || undefined}
      className="hero-pin tone-fixed relative z-20 bg-[#e9e9e9] text-[#0a0a0a] outline-none"
    >
      <h1 className="sr-only">{NAME}</h1>
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas
          key={run}
          ref={canvas}
          aria-hidden="true"
          data-testid="hero-glasses"
          className="hero-canvas absolute inset-0 size-full"
        />
        <Image
          src={SITTING.src}
          width={SITTING.width}
          height={SITTING.height}
          alt=""
          loading="eager"
          className="hero-fallback absolute top-20 right-[8%] h-[38svh] w-auto lg:top-auto lg:bottom-[10svh] lg:h-[70svh]"
        />

        <div
          ref={start}
          className="hero-start absolute inset-x-4 bottom-6 flex flex-col items-start gap-2 sm:inset-x-10 sm:bottom-8 sm:flex-row sm:items-end sm:justify-between"
        >
          {/* Seen only: the h1 says it */}
          <p
            aria-hidden="true"
            className="font-mono text-xs leading-relaxed tracking-[0.2em] uppercase"
          >
            {NAME}
            <br />
            {ROLE}
          </p>
          <ScrollCue />
        </div>

        <div
          ref={words}
          className="hero-words pointer-events-none absolute inset-x-4 bottom-6 grid gap-5 sm:inset-x-10 landscape:inset-y-0 landscape:right-auto landscape:content-center landscape:gap-[min(3.5rem,6svh)]"
        >
          <Headline />
          <div className="grid gap-2 sm:gap-3 landscape:max-w-[44vw]">
          <p className="text-xl leading-snug font-medium text-balance sm:text-2xl">{SENTENCE}</p>
          {/* #404040 on the room's grey: 8.5:1 */}
          <p className="max-w-[46ch] text-base leading-snug text-[#404040] sm:text-xl">
            {COPY}
          </p>
          </div>
        </div>
      </div>
    </section>
  );
}
