"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { HeroGrid } from "@/components/hero/hero-grid";
import { pushAt } from "./push-timeline";

const POSES = [0, 1, 2, 3, 4] as const;
/** how far down her drawings her hands are (the ceiling's edge): the same in all five, which share one frame, so a dissolve happens in place */
const HANDS_AT = 0.0464;

/**
 * The intro's picture (after huyml.co): a black screen like a ceiling; Arij comes up from the bottom of the screen, her hands on its
 * lower edge, and pushes it up and off the top, and her name is left on the white below it. The white is a panel that grows from the
 * bottom with the ceiling's edge; she stands at the edge, her hands on it. Drawn each frame from push-timeline.ts. Decorative
 * (aria-hidden: the hero has the real h1).
 */
export function PushIntro() {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const walker = useRef<HTMLDivElement>(null);
  const poses = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = pushAt((now - t0) / 1000);
      if (panel.current) panel.current.style.height = `${p.edge * 100}%`;
      // five drawings, dissolving in place into one another (the weights add up to one)
      POSES.forEach((k) => {
        const el = poses.current[k];
        if (el) el.style.opacity = String(p.pose[k]);
      });
      // she rises with the ceiling's edge, her hands on it (nothing else moves her, so it is one smooth glide); the jump when she
      // lets go is a hop
      if (walker.current) {
        walker.current.style.top = `${(1 - p.hand) * 100}%`;
        walker.current.style.transform = `translate(-50%, ${-HANDS_AT * 100}%) translateY(${-p.hop * 32}px)`;
      }
      // immersion: the whole screen swells towards the viewer, softening, and fades to the page under it
      if (root.current) {
        const out = 1 - p.screen;
        root.current.style.opacity = String(p.screen);
        root.current.style.transform = out > 0 ? `scale(${1 + out * out * 0.6})` : "";
        root.current.style.filter = out > 0 ? `blur(${out * 12}px)` : "";
      }
      if (!p.done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={root}
      data-testid="push-intro"
      className="absolute inset-0 overflow-hidden bg-black"
      style={{ "--hs": "min(64svh, 120vw)" } as React.CSSProperties}
    >
      <div ref={panel} className="absolute inset-x-0 bottom-0 h-0 bg-white">
        {/* the name sits still on the page; the panel only uncovers it */}
        <div className="absolute inset-0 overflow-hidden">
          {/* the hero's own hairline grid, so the white is the same page the intro opens onto */}
          <div className="absolute inset-x-0 bottom-0 h-svh">
            <HeroGrid />
          </div>
          <div className="absolute inset-x-0 bottom-0 grid h-svh place-content-center">
            <p className="text-center font-display text-[15vw] leading-[0.78] font-extrabold tracking-[-0.085em] text-[#0a0a0a] uppercase [font-stretch:100%] sm:text-[10.5vw]">
              {/* the hero headline's own style: the first line out of focus, the second sharp */}
              <span className="block text-[#3a3a3a] blur-[6px]">My</span>
              <span className="block">Portfolio</span>
            </p>
          </div>
        </div>
      </div>
      {/* she stands under the ceiling's edge, her hands on it */}
      <div
        ref={walker}
        className="absolute top-full left-1/2"
        style={{ height: "var(--hs)", width: "calc(var(--hs) * 562 / 950)" }}
      >
        {POSES.map((k) => (
          <div
            key={k}
            ref={(el) => {
              poses.current[k] = el;
            }}
            className="absolute inset-0"
            style={{ opacity: k === 0 ? 1 : 0 }}
          >
            <Image src={`/arij-ceil-${k}.png`} width={562} height={950} alt="" priority className="size-full max-w-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
