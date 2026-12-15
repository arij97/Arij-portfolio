"use client";

import { useEffect, useRef } from "react";
import { trailAlpha } from "./pixel-math";

const ACCENT = "203, 112, 135"; // dusty pink #cb7087
const LIFE = 650; // ms for a shadow to fade out
const SPACING = 5; // px between shadow stamps, so fast moves stay smooth
const MAX_SPOTS = 140;
/** Radius of each soft shadow, in px: thin, round and blurred, no hard edges. */
export const TRAIL_RADIUS = 24;
/** Opacity at the centre of the newest shadow: subtle on both the black and white sections. */
export const TRAIL_OPACITY = 0.08;

type Spot = { x: number; y: number; born: number };

/**
 * Site-wide, subtle cursor trail: a soft pink shadow that follows a mouse with a little lag
 * and fades out when it stops. Blur to focus, in miniature: the cursor's wake is out of focus.
 * Fixed over the page (above content, below the header and assistant), never catches clicks.
 * Off for touch and with reduced motion; hidden from screen readers.
 */
export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const spots: Spot[] = [];
    let last: { x: number; y: number } | null = null;
    let frame = 0;

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    function draw() {
      frame = 0;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas!.width !== Math.round(w * dpr) || canvas!.height !== Math.round(h * dpr)) {
        canvas!.width = Math.round(w * dpr);
        canvas!.height = Math.round(h * dpr);
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, w, h);
      const now = performance.now();
      while (spots.length && trailAlpha(now - spots[0].born, LIFE) <= 0) spots.shift();
      for (const { x, y, born } of spots) {
        const age = trailAlpha(now - born, LIFE);
        // Older shadows spread a little wider as they fade: they drift out of focus
        const r = TRAIL_RADIUS * (1.3 - 0.3 * age);
        const g = ctx!.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${ACCENT}, ${TRAIL_OPACITY * age})`);
        g.addColorStop(1, `rgba(${ACCENT}, 0)`);
        ctx!.fillStyle = g;
        ctx!.fillRect(x - r, y - r, r * 2, r * 2);
      }
      if (spots.length > 0) schedule();
    }

    const stamp = (x: number, y: number, born: number) => {
      spots.push({ x, y, born });
      if (spots.length > MAX_SPOTS) spots.shift();
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const born = performance.now();
      const p = { x: e.clientX, y: e.clientY };
      if (!last) {
        stamp(p.x, p.y, born);
      } else {
        // Fill the gap between events so a quick flick is a smooth smear, not dots
        const dist = Math.hypot(p.x - last.x, p.y - last.y);
        if (dist < SPACING) return;
        const steps = Math.min(16, Math.floor(dist / SPACING));
        for (let i = 1; i <= steps; i++) {
          stamp(last.x + ((p.x - last.x) * i) / steps, last.y + ((p.y - last.y) * i) / steps, born);
        }
      }
      last = p;
      schedule();
    };
    const reset = () => {
      last = null; // scrolling or leaving the window: don't smear across the jump
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", reset, { passive: true });
    document.addEventListener("pointerleave", reset);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", reset);
      document.removeEventListener("pointerleave", reset);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      data-testid="cursor-trail"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[25] block h-full w-full"
    />
  );
}
