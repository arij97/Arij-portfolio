"use client";

import { useEffect, useState } from "react";

/**
 * "Pause motion", bottom left of the hero (phones: top left, clear of the cards): stops the turning tiles in the headlines across the page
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
      className="absolute top-24 left-4 z-30 sm:top-auto sm:bottom-6 inline-flex min-h-11 items-center gap-2 border border-white/40 px-4 font-mono text-xs tracking-[0.18em] text-white/80 uppercase transition-colors hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:left-10"
    >
      <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );
}
