"use client";

import { useRef } from "react";
import { CUE } from "./hero-data";

/**
 * "Scroll to put them on", at the bottom of the hero: small mono capitals with a pink square. A real button, so it
 * can also be pressed (Enter, Space or a tap): it scrolls to where the glasses are on and the room is sharp.
 * Reduced motion: hidden, the hero is already sharp (globals.css .hero-start).
 */
export function ScrollCue() {
  const button = useRef<HTMLButtonElement>(null);

  const enter = () => {
    const section = button.current?.closest("section");
    if (!section) return;
    const r = section.getBoundingClientRect();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    window.scrollTo({ top: window.scrollY + r.bottom - window.innerHeight, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <button
      ref={button}
      type="button"
      onClick={enter}
      data-testid="scroll-cue"
      className="flex min-h-11 shrink-0 items-center gap-2.5 font-mono text-xs tracking-[0.2em] whitespace-nowrap text-[#0a0a0a] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      {CUE}
      <span aria-hidden="true" className="size-2 bg-brand" />
    </button>
  );
}
