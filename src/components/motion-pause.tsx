"use client";

import { useEffect, useState } from "react";

/**
 * "Pause motion", top right of the hero: stops the turning tiles in the headlines across the page
 * (html[data-motion-paused], globals.css .morph-face), since they'd otherwise turn for as long as
 * the page is open (WCAG 2.2.2). Hidden under reduced motion, where nothing turns.
 */
export function MotionPause() {
  const [paused, setPaused] = useState(false);
  const [motion, setMotion] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setMotion(!(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true));
  }, []);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-motion-paused", paused);
  }, [paused]);

  return (
    <button
      type="button"
      aria-pressed={paused}
      onClick={() => setPaused((p) => !p)}
      hidden={!motion}
      className="absolute top-24 right-4 z-30 inline-flex min-h-11 items-center gap-2 border border-[#0a0a0a] bg-white px-4 font-mono text-xs tracking-[0.18em] text-[#0a0a0a] uppercase transition-colors hover:bg-[#0a0a0a] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff0045] sm:right-10"
    >
      <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );
}
