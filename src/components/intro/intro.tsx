"use client";

import { useCallback, useEffect, useState } from "react";
import { SiteNav } from "@/components/site-nav";
import { INTRO_S, LAND_S } from "./intro-timeline";
import { LogoIntro } from "./logo-intro";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Any of these ends the intro at once: the visitor wants the page, not the show. */
const SKIP_EVENTS = ["wheel", "pointerdown", "keydown", "touchstart"] as const;

/**
 * Top of the home page, in about four and a half seconds (after prompt-motion's showreel template: one beat every
 * half second at 120 BPM, each shot made out of the one before): the four shapes of Arij's mark are all there is. A
 * pink pixel snaps in and turns into the circle, the other three slide in and lock the mark together, it turns
 * three-dimensional and all the way round, splits, and the camera pushes into the gap until the screen is the page's own
 * colour: the landing page is there, with nothing to fade (logo-intro.tsx, intro-timeline.ts). The page is handed
 * over just before the end (html[data-landed]: the headline starts writing, the nav shows).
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
  const unavailable = useCallback(() => {}, []); // the timers below end it on time with or without WebGL

  useEffect(() => {
    if (prefersReducedMotion() || window.location.hash) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
      end();
      return;
    }
    const land = window.setTimeout(() => setLanded(true), LAND_S * 1000);
    // Nothing can stay stuck: it ends on time even if frames stall
    const done = window.setTimeout(end, (INTRO_S + 0.15) * 1000);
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
        // Decorative and see-through to the pointer; the page's own grey, so the last frame is the page
        <div
          data-intro-pull=""
          data-testid="intro"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-[#e9e9e9]"
        >
          <LogoIntro onUnavailable={unavailable} />
        </div>
      )}
    </>
  );
}
