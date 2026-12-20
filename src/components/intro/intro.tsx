"use client";

import { useCallback, useEffect, useState } from "react";
import { SiteNav } from "@/components/site-nav";
import { PushIntro } from "./push-intro";
import { INTRO_S, LAND_S } from "./push-timeline";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Any of these ends the intro at once: the visitor wants the page, not the show. */
const SKIP_EVENTS = ["wheel", "pointerdown", "keydown", "touchstart"] as const;

/**
 * Top of the home page, in about four seconds (after huyml.co's intro): a black screen; Arij leans on its edge and pushes
 * it off to the right, and her name is left on the white behind it; then the screen fades to the landing page
 * (push-intro.tsx, push-timeline.ts). The page is handed over as it fades (html[data-landed]: the headline starts writing,
 * the nav shows).
 *
 * Not a gate: the overlay ignores the pointer, and any scroll, click, touch or key (Esc included) jumps straight
 * to the end. Decorative: screen readers get the hero's own h1. Reduced motion, or arriving on a #link: no intro at all.
 */
export function Intro() {
  const [playing, setPlaying] = useState(true);
  const [landed, setLanded] = useState(false);
  const end = useCallback(() => {
    setLanded(true);
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || window.location.hash) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
      end();
      return;
    }
    const land = window.setTimeout(() => setLanded(true), LAND_S * 1000);
    // Nothing can stay stuck: it ends on time even if frames stall
    const done = window.setTimeout(end, (INTRO_S + 0.1) * 1000);
    SKIP_EVENTS.forEach((type) => window.addEventListener(type, end, { passive: true }));
    return () => {
      window.clearTimeout(land);
      window.clearTimeout(done);
      SKIP_EVENTS.forEach((type) => window.removeEventListener(type, end));
    };
  }, [end]);

  // The page is handed over: the headline can start writing, the nav shows
  useEffect(() => {
    if (landed) document.documentElement.dataset.landed = "";
  }, [landed]);

  return (
    <>
      {/* Skip link, first in tab order once the intro is gone (WCAG 2.4.1) */}
      {!playing && (
        <a
          href="#hero"
          className="fixed top-3 left-3 z-50 -translate-y-24 bg-white px-4 py-3 font-mono text-xs font-medium tracking-[0.18em] text-black uppercase transition-transform focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Skip to content
        </a>
      )}
      <SiteNav visible={landed} />

      {playing && (
        // Decorative and see-through to the pointer: a black screen pushed off by Arij, her name left behind, then the page
        <div data-intro-pull="" data-testid="intro" aria-hidden="true" className="pointer-events-none fixed inset-0 z-40">
          <PushIntro />
        </div>
      )}
    </>
  );
}
