"use client";

import { useEffect, useRef } from "react";
import { cellsBetween, trailAlpha, type Cell } from "./pixel-math";

const ACCENT = "#ff3b12";
const CELL = 28; // px, same grid size as the hero's pixel field
const LIFE = 700; // ms for a cell to fade out
/** Opacity of the newest cell: subtle on both the black and white sections. */
export const TRAIL_OPACITY = 0.22;

/**
 * Site-wide, subtle cursor trail: linked #ff3b12 cells that fade out behind a mouse.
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

    const trail = new Map<string, { cell: Cell; born: number }>();
    let last: Cell | null = null;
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
      ctx!.fillStyle = ACCENT;
      const now = performance.now();
      for (const [key, { cell, born }] of trail) {
        const a = TRAIL_OPACITY * trailAlpha(now - born, LIFE);
        if (a <= 0) {
          trail.delete(key);
          continue;
        }
        ctx!.globalAlpha = a;
        // Exact cells on whole pixels: overlapping translucent cells would show as grid lines
        ctx!.fillRect(cell[0] * CELL, cell[1] * CELL, CELL, CELL);
      }
      ctx!.globalAlpha = 1;
      if (trail.size > 0) schedule();
    }

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const cell: Cell = [Math.floor(e.clientX / CELL), Math.floor(e.clientY / CELL)];
      const born = performance.now();
      for (const c of last ? cellsBetween(last, cell) : [cell]) {
        trail.set(`${c[0]},${c[1]}`, { cell: c, born });
      }
      last = cell;
      schedule();
    };
    const reset = () => {
      last = null; // scrolling or leaving the window: don't bridge across the jump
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
