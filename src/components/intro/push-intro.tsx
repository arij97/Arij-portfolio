"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { HeroGrid } from "@/components/hero/hero-grid";
import { pushAt } from "./push-timeline";

const POSES = [0, 1, 2, 3, 4] as const;
/** where, across each drawing, the wall's edge is (her hands on it): the same in all five, which share one frame, so a dissolve happens in place */
const EDGE_AT = 0.951;

/**
 * The intro's picture (after huyml.co): a black screen; Arij leans on its edge and pushes it off to the right, and her name
 * is left on the white behind it. The white is a panel that grows from the left with the wall's edge; she stands at its
 * edge, her hands on the wall. Drawn each frame from push-timeline.ts. Decorative (aria-hidden: the hero has the real h1).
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
      if (panel.current) panel.current.style.width = `${p.edge * 100}%`;
      // five drawings, dissolving in place into one another
      const w = p.pose;
      POSES.forEach((k) => {
        const el = poses.current[k];
        // the weights add up to one: a plain dissolve, in place
        if (el) el.style.opacity = String(w[k]);
      });
      // she slides along with the wall's edge, her hands on it (nothing else moves her, so it is one smooth glide); the jump when she
      // lets go is a hop
      if (walker.current) {
        walker.current.style.left = `${p.hand * 100}%`;
        walker.current.style.transform = `translate(${-EDGE_AT * 100}%, ${-p.hop * 32}px)`;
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
    <div ref={root} data-testid="push-intro" className="absolute inset-0 overflow-hidden bg-black">
      <div ref={panel} className="absolute inset-y-0 left-0 w-0 bg-white">
        {/* the name sits still on the page; the panel only uncovers it */}
        <div className="absolute inset-0 overflow-hidden">
          {/* the hero's own hairline grid, so the white is the same page the intro opens onto */}
          <div className="absolute inset-y-0 left-0 w-screen">
            <HeroGrid />
          </div>
          <div className="absolute inset-y-0 left-0 grid w-screen place-content-center">
          <p className="text-center font-display text-[15vw] leading-[0.78] font-extrabold tracking-[-0.085em] text-[#0a0a0a] uppercase [font-stretch:100%] sm:text-[10.5vw]">
              {/* the hero headline's own style: the first line out of focus, the second sharp */}
              <span className="block text-[#3a3a3a] blur-[6px]">My</span>
              <span className="block">Portfolio</span>
            </p>
          </div>
        </div>
      </div>
      {/* she stands with the wall's edge at the right of her picture (her hands on it) */}
      <div
        ref={walker}
        className="absolute bottom-[10svh] left-0 aspect-[647/924] h-[min(58svh,88vw)] origin-bottom"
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
            <Image src={`/arij-solo-${k}.png`} width={647} height={924} alt="" priority className="size-full max-w-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
