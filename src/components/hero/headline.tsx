"use client";

import { useEffect, useRef } from "react";
import { HEADLINE } from "./hero-data";

/** ms between one letter coming into focus and the next */
const WAVE_MS = 48;

/**
 * "From blur to focus.", in two huge lines. Once the intro has handed over (the section's data-words, room-scene.ts) the
 * letters come into focus one after the other, left to right, in one smooth wave, and then nothing moves.
 * Reduced motion or no scripting: every letter is there from the start. One phrase for screen readers.
 */
export function Headline() {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const h2 = heading.current!;
    const section = h2.closest("section");
    if (!section || (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true)) return;
    const letters = [...h2.querySelectorAll<HTMLElement>(".hero-letter")];
    let timers: number[] = [];
    const follow = () => {
      timers.forEach(window.clearTimeout);
      timers = [];
      if (section.hasAttribute("data-words")) {
        // a beat after the page settles, so the eye is on the headline when it comes into focus
        letters.forEach((l, i) => timers.push(window.setTimeout(() => (l.dataset.in = ""), 350 + i * WAVE_MS)));
      } else {
        for (const l of letters) delete l.dataset.in;
      }
    };
    const watch = new MutationObserver(follow);
    watch.observe(section, { attributes: true, attributeFilter: ["data-words"] });
    follow();
    return () => {
      watch.disconnect();
      timers.forEach(window.clearTimeout);
    };
  }, []);

  return (
    <h2
      ref={heading}
      aria-label={HEADLINE.join(" ")}
      className="relative font-display text-[14.7vw] leading-[0.78] font-extrabold tracking-[-0.085em] uppercase [font-stretch:100%] landscape:text-[min(10.5vw,24svh)]"
    >
      {HEADLINE.map((line, i) => (
        <span
          key={line}
          className="hero-line whitespace-nowrap"
          // the first line rests a little soft, the second sharp: from blur to focus
          style={
            i === 0
              ? ({
                  "--rest-blur": "0.015em",
                  "--rest-opacity": 0.82,
                } as React.CSSProperties)
              : undefined
          }
        >
          {[...line].map((c, k) =>
            c === " " ? (
              " "
            ) : (
              <span key={k} className="hero-letter" aria-hidden="true">
                {c}
              </span>
            ),
          )}
        </span>
      ))}
    </h2>
  );
}
