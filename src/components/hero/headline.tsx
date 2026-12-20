"use client";

import { useEffect, useRef } from "react";
import {
  hopMs,
  hopPose,
  LAND_MS,
  squash,
  type Spot,
} from "@/components/hero-hopper-math";
import { HEADLINE } from "./hero-data";

/**
 * "From blur to focus.", in two huge lines. Once the glasses are on (the section's data-words, glasses-scene.ts), the
 * site's focus square drops in and hops from letter to letter; each one comes into focus as it lands, and the square
 * rests on the full stop. About four seconds, then nothing moves; scrolling back up and down again replays it.
 * Reduced motion, no WebGL or no scripting: every letter is there, and no square. One phrase for screen readers.
 */
export function Headline() {
  const heading = useRef<HTMLHeadingElement>(null);
  const square = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const h2 = heading.current!;
    const sq = square.current!;
    const section = h2.closest("section");
    if (
      !section ||
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true)
    )
      return;
    const letters = [...h2.querySelectorAll<HTMLElement>(".hero-letter")];
    let raf = 0;
    let at = -1; // the letter it is on; letters.length once it has finished
    let since = 0;
    let size = 0;
    let spots: Spot[] = [];

    const measure = () => {
      const box = h2.getBoundingClientRect();
      size = Math.max(18, parseFloat(getComputedStyle(h2).fontSize) * 0.16);
      sq.style.width = sq.style.height = `${size}px`;
      spots = letters.map((l) => {
        const r = l.getBoundingClientRect();
        const line = l.closest(".hero-line")!.getBoundingClientRect();
        // the top of a capital sits a little below the top of its line
        return {
          x: r.left + r.width / 2 - box.left,
          y: line.top - box.top + (line.height / 0.78) * 0.045 + 2,
        };
      });
    };
    /** Stands the square's bottom edge on a spot */
    const place = (p: Spot, turn = 0, sx = 1, sy = 1) => {
      sq.style.transform = `translate(${p.x - size / 2}px, ${p.y + 2 - size / 2 - (size * sy) / 2}px) scale(${sx}, ${sy}) rotate(${0.38 + turn}rad)`;
    };
    const tick = (now: number) => {
      const to = spots[at]!;
      const from = at
        ? spots[at - 1]!
        : { x: to.x - size * 3, y: to.y - size * 5 };
      const hop = hopMs(from, to);
      const t = now - since;
      if (t < hop) {
        const pose = hopPose(from, to, Math.max(0, t / hop), size * 2.2);
        place(pose, pose.turn);
      } else {
        letters[at]!.dataset.in = "";
        const { sx, sy } = squash((t - hop) / LAND_MS);
        place(to, 0, sx, sy);
        if (t >= hop + LAND_MS) {
          at += 1;
          since = now;
          if (at === letters.length) return place(to);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    const follow = () => {
      const on = section.hasAttribute("data-words");
      if (on === at >= 0) return;
      cancelAnimationFrame(raf);
      sq.hidden = !on;
      if (on) {
        measure();
        at = 0;
        since = performance.now();
        raf = requestAnimationFrame(tick);
      } else {
        at = -1;
        for (const l of letters) delete l.dataset.in;
      }
    };
    const watch = new MutationObserver(follow);
    watch.observe(section, {
      attributes: true,
      attributeFilter: ["data-words"],
    });
    const onResize = () => {
      if (at < 0) return;
      measure();
      if (at === letters.length) place(spots[at - 1]!);
    };
    window.addEventListener("resize", onResize);
    follow();
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      window.removeEventListener("resize", onResize);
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
      <span
        ref={square}
        hidden
        aria-hidden="true"
        className="absolute top-0 left-0 bg-[#0a0a0a]"
      >
        <span className="absolute inset-1/4 border-2 border-brand" />
        <span className="absolute bottom-1/4 left-1/4 size-[14%] bg-brand" />
      </span>
    </h2>
  );
}
