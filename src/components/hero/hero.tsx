"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { HeroGrid } from "./hero-grid";
import { Headline } from "./headline";
import { COPY, NAME, SENTENCE, SITTING } from "./hero-data";
import { startRoom } from "./room-scene";

/**
 * Hero: from blur to focus. Once the logo intro has handed over, a bright room, sharp, with Arij sitting in it, and "From blur to focus." written letter by letter beside her (headline.tsx), above her own words. One screen, in
 * ordinary scrolling: nothing pins, nothing follows the scroll or the pointer (three.js: room-scene.ts, room-model.ts,
 * room-path.ts).
 *
 * Fixed light colours in both themes. The scene is decorative; the words are real text, there for screen readers
 * from the start. While the 3D loads: Arij's picture where she will be. Reduced motion: the words there from the
 * start. No WebGL or no scripting: Arij's picture and the words.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState(false);
  const [run, setRun] = useState(0); // one more each time the 3D has to start again

  useEffect(() => {
    const abort = new AbortController();
    let stop = () => {};
    startRoom(
      { section: section.current!, canvas: canvas.current! },
      abort.signal,
      () => setRun((r) => r + 1),
    )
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
      className="hero-pin tone-fixed relative z-20 bg-white text-[#0a0a0a] outline-none"
    >
      <h1 className="sr-only">{NAME}</h1>
      <div className="hero-stage relative h-svh overflow-hidden">
        <HeroGrid />
        <canvas
          key={run}
          ref={canvas}
          aria-hidden="true"
          data-testid="hero-room"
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
          className="hero-words pointer-events-none absolute inset-x-4 bottom-6 grid gap-5 sm:inset-x-10 landscape:inset-y-0 landscape:right-auto landscape:content-center landscape:gap-[min(3.5rem,6svh)]"
        >
          <Headline />
          <div className="grid gap-2 sm:gap-3 landscape:max-w-[44vw]">
          <p className="text-xl leading-snug font-medium text-balance sm:text-2xl">{SENTENCE}</p>
          {/* #404040 on white: 10:1 */}
          <p className="max-w-[46ch] text-base leading-snug text-[#404040] sm:text-xl">
            {COPY}
          </p>
          </div>
        </div>
      </div>
    </section>
  );
}
