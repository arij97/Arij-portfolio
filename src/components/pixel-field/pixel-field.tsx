"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { bayer, cellsBetween, pixelAlpha, shade, trailAlpha, type Cell } from "./pixel-math";

const ACCENT = "#ff3b12";
const CELL = 28; // px: one grid for the shaded field and the cursor trail
const LIFE = 900; // ms a trail cell takes to fade out
const TRAIL_MAX = 0.55; // opacity of the newest trail cell
const FIELD_MAX = 0.85; // opacity cap for the shaded field

/** Where the shaded field sits, in px within the canvas. Clear of the hero text. */
function fieldBox(w: number, h: number, wide: boolean) {
  return wide
    ? { x0: w * 0.6, x1: w, y0: 80, y1: h * 0.66 } // right of the headline
    : { x0: 0, x1: w, y0: 64, y1: 64 + window.innerHeight * 0.3 }; // above it on phones
}

/**
 * Decorative #ff3b12 grid over the hero:
 * - a shaded (ordered-dither) field in the empty area, in big joined cells;
 * - a linked trail of cells behind a mouse cursor, fading out (off for touch and reduced motion).
 */
export function PixelField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.matchMedia("(min-width: 768px)");
    const trail = new Map<string, { cell: Cell; born: number }>();
    let last: Cell | null = null;
    let frame = 0;

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    function draw() {
      frame = 0;
      const { width: w, height: h } = canvas!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas!.width !== pw || canvas!.height !== ph) {
        canvas!.width = pw;
        canvas!.height = ph;
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, w, h);
      ctx!.fillStyle = ACCENT;

      // +0.5px overlap hides hairline seams between joined cells
      const fill = (c: number, r: number, a: number) => {
        ctx!.globalAlpha = a;
        ctx!.fillRect(c * CELL, r * CELL, CELL + 0.5, CELL + 0.5);
      };

      // Shaded field
      const box = fieldBox(w, h, wide.matches);
      const strength = (wide.matches ? 1 : 0.6) * FIELD_MAX;
      const field = new Map<string, number>();
      for (let r = Math.floor(box.y0 / CELL); r * CELL < box.y1; r++) {
        for (let c = Math.floor(box.x0 / CELL); c * CELL < box.x1; c++) {
          const nx = (c * CELL + CELL / 2 - box.x0) / (box.x1 - box.x0);
          const ny = (r * CELL + CELL / 2 - box.y0) / (box.y1 - box.y0);
          const a = pixelAlpha(shade(nx, ny, "right"), bayer(c, r), 0) * strength;
          if (a > 0) {
            field.set(`${c},${r}`, a);
            fill(c, r, a);
          }
        }
      }

      // Cursor trail, on top of the field
      const now = performance.now();
      for (const [key, { cell, born }] of trail) {
        const a = TRAIL_MAX * trailAlpha(now - born, LIFE);
        if (a <= 0) {
          trail.delete(key);
          continue;
        }
        if (a > (field.get(key) ?? 0)) fill(cell[0], cell[1], a);
      }
      ctx!.globalAlpha = 1;

      if (trail.size > 0) schedule();
    }

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) {
        last = null;
        return;
      }
      const cell: Cell = [Math.floor(x / CELL), Math.floor(y / CELL)];
      const born = performance.now();
      for (const c of last ? cellsBetween(last, cell) : [cell]) {
        trail.set(`${c[0]},${c[1]}`, { cell: c, born });
      }
      last = cell;
      schedule();
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(canvas);
    wide.addEventListener("change", schedule);
    if (!reduced) window.addEventListener("pointermove", onPointer, { passive: true });
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      wide.removeEventListener("change", schedule);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      data-testid="pixel-field"
      aria-hidden="true"
      // Explicit full size: without it, a positioned canvas takes its height from its own
      // backing store, and every redraw at devicePixelRatio would grow it again.
      className={cn("pointer-events-none block h-full w-full", className)}
    />
  );
}
