"use client";

import { useRef } from "react";

/**
 * "Scroll to enter", bottom right of the hero (after dakshgajjar.com's "Scroll to follow the thread"):
 * small mono capitals with a pink square. A real button, so it can also be pressed (Enter, Space or a
 * tap) to take you on: it scrolls to the end of the hero. Reduced motion: it jumps instead of gliding.
 */
export function ScrollCue() {
  const button = useRef<HTMLButtonElement>(null);

  const enter = () => {
    const section = button.current?.closest("section");
    if (!section) return;
    const r = section.getBoundingClientRect();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    window.scrollTo({ top: window.scrollY + r.bottom, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <button
      ref={button}
      type="button"
      onClick={enter}
      data-testid="scroll-cue"
      className="flex min-h-11 shrink-0 items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] whitespace-nowrap text-[#0a0a0a]/70 uppercase transition-colors hover:text-[#0a0a0a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff0045]"
    >
      Scroll to enter
      <span aria-hidden="true" className="size-2 bg-[#ff0045]" />
    </button>
  );
}
