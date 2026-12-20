"use client";

import { PINK_RGB } from "@/lib/brand";
import { useEffect, useRef } from "react";
import { along, beadSpots, followTrail, pathLength, type Pt } from "./neuron-math";

/** Half the cursor square's side, px: small, so it sits round the system cursor without hiding what's under it */
export const SQUARE_HALF = 5;
/** Points in the trail's path: how far it can trail behind a quick move */
export const TRAIL_POINTS = 16;
/** The strongest the squares ever get: present, never louder than the page */
export const TRAIL_OPACITY = 0.6;
const FOLLOW = 0.42; // how quickly the axon catches up with the pointer, per frame
const PULSE_MS = 520; // a firing pulse, along the trail
const INTERACTIVE = 'a, button, [role="button"], input, select, textarea, summary, label';

/**
 * The cursor, as squares: a small pink square at the pointer, and a trail of smaller squares behind
 * it along the pointer's path, fading out. When you stop, the trail draws itself back in. Over
 * anything clickable the square grows a little; entering it or pressing sends a pulse down the trail
 * and a square frame out from the cursor. The system cursor stays as it is.
 * Fixed over the page (above content, below the header), never catches clicks; mouse and pen only;
 * off with reduced motion; hidden from screen readers. Draws only while something is changing.
 */
export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let head: Pt | null = null;
    let trail: Pt[] = [];
    let shown = 0; // 0..1, fades in on the first move and out when the pointer leaves
    let present = false;
    let reach = 0; // 0..1, over something clickable
    let over = false;
    let overEl: Element | null = null;
    let fired = -Infinity;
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
      if (!head) return;

      const now = performance.now();
      trail = followTrail(trail, head, FOLLOW);
      shown += ((present ? 1 : 0) - shown) * 0.18;
      reach += ((over ? 1 : 0) - reach) * 0.2;
      const pulse = (now - fired) / PULSE_MS; // 0..1 while firing
      const firing = pulse >= 0 && pulse <= 1;
      const a = TRAIL_OPACITY * shown;
      const c = trail[0]!;
      const sq = (x: number, y: number, half: number, alpha: number) => {
        ctx!.fillStyle = `rgba(${PINK_RGB}, ${alpha})`;
        ctx!.fillRect(x - half, y - half, half * 2, half * 2);
      };

      // The trail: small squares along the recent path, smaller and fainter towards the end
      const L = pathLength(trail);
      if (L > 6) {
        for (const d of beadSpots(L)) {
          const { p } = along(trail, d);
          const k = 1 - d / L;
          sq(p.x, p.y, 1.5 + 2 * k, a * (0.25 + 0.5 * k));
        }
        if (firing) {
          // the pulse, a bright square running down the trail
          const { p } = along(trail, pulse * L);
          sq(p.x, p.y, 3, shown * (1 - pulse * 0.6));
        }
      }

      // The cursor's square (a touch bigger over anything clickable); a square frame grows out as it fires
      sq(c.x, c.y, SQUARE_HALF + reach * 1.5, a);
      if (firing) {
        const r = SQUARE_HALF + 3 + pulse * 14;
        ctx!.strokeStyle = `rgba(${PINK_RGB}, ${a * (1 - pulse)})`;
        ctx!.lineWidth = 1;
        ctx!.strokeRect(c.x - r, c.y - r, r * 2, r * 2);
      }

      const settled =
        L < 0.5 && Math.abs(shown - (present ? 1 : 0)) < 0.01 && Math.abs(reach - (over ? 1 : 0)) < 0.01 && !firing;
      if (!settled) schedule();
      if (settled && !present) head = null; // gone: clear on the next frame
    }

    const fire = () => {
      fired = performance.now();
      schedule();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const p = { x: e.clientX, y: e.clientY };
      if (!head) trail = Array.from({ length: TRAIL_POINTS }, () => ({ ...p }));
      head = p;
      present = true;
      const el = e.target instanceof Element ? e.target.closest(INTERACTIVE) : null;
      over = el !== null;
      if (el && el !== overEl) fire(); // entering something clickable
      overEl = el;
      schedule();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || e.pointerType === "pen") fire();
    };
    const onLeave = () => {
      present = false;
      over = false;
      overEl = null;
      schedule();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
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
