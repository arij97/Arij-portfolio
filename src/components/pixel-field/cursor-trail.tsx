"use client";

import { useEffect, useRef } from "react";
import { along, beadSpots, followTrail, makeDendrites, pathLength, polar, type Pt } from "./neuron-math";

const PINK = "255, 0, 69"; // #ff0045
/** The cell body's radius, px: small, so it sits round the system cursor without hiding what's under it */
export const SOMA_RADIUS = 5;
/** Points in the axon's path: how far it can trail behind a quick move */
export const AXON_POINTS = 16;
/** The strongest the neuron's lines ever get: present, never louder than the page */
export const NEURON_OPACITY = 0.6;
const FOLLOW = 0.42; // how quickly the axon catches up with the pointer, per frame
const PULSE_MS = 520; // a firing pulse, soma to axon tip
const INTERACTIVE = 'a, button, [role="button"], input, select, textarea, summary, label';

/**
 * The cursor, as a neuron: a small pink cell body at the pointer, dendrites branching round it, and
 * an axon trailing behind along the pointer's path, beaded with myelin and ending in terminals.
 * When you stop, the axon draws itself back in. Over anything clickable the dendrites reach out;
 * entering it or pressing fires a pulse down the axon. The system cursor stays as it is.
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

    const dendrites = makeDendrites();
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

    const line = (a: Pt, b: Pt, width: number, alpha: number) => {
      ctx.strokeStyle = `rgba(${PINK}, ${alpha})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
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
      const a = NEURON_OPACITY * shown;
      const c = trail[0]!;
      ctx!.lineCap = "round";

      // The axon: a smooth curve through the recent path, beaded with myelin, ending in terminals
      const L = pathLength(trail);
      if (L > 6) {
        ctx!.strokeStyle = `rgba(${PINK}, ${a * 0.75})`;
        ctx!.lineWidth = 1.4;
        ctx!.beginPath();
        ctx!.moveTo(c.x, c.y);
        for (let i = 1; i < trail.length - 1; i++) {
          const m = { x: (trail[i]!.x + trail[i + 1]!.x) / 2, y: (trail[i]!.y + trail[i + 1]!.y) / 2 };
          ctx!.quadraticCurveTo(trail[i]!.x, trail[i]!.y, m.x, m.y);
        }
        ctx!.lineTo(trail[trail.length - 1]!.x, trail[trail.length - 1]!.y);
        ctx!.stroke();
        for (const d of beadSpots(L)) {
          const { p, angle } = along(trail, d);
          line(polar(p, angle + Math.PI, 4), polar(p, angle, 4), 3.4, a * 0.55);
        }
        const tip = along(trail, L);
        const dir = along(trail, Math.max(0, L - 4)).angle;
        for (const turn of [-0.55, 0, 0.55]) {
          const end = polar(tip.p, dir + turn, 6 * Math.min(1, L / 40));
          line(tip.p, end, 1, a * 0.7);
          ctx!.fillStyle = `rgba(${PINK}, ${a * 0.8})`;
          ctx!.beginPath();
          ctx!.arc(end.x, end.y, 1.4, 0, Math.PI * 2);
          ctx!.fill();
        }
        if (firing) {
          // the signal, a bright point running down the axon
          const { p } = along(trail, pulse * L);
          ctx!.fillStyle = `rgba(${PINK}, ${shown * (1 - pulse * 0.6)})`;
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // The dendrites: they lean back as you move and reach out over anything clickable
      const lean = trail[1] ? Math.atan2(trail[1].y - c.y, trail[1].x - c.x) : 0;
      const pull = Math.min(1, L / 60) * 0.25;
      for (const den of dendrites) {
        const len = den.length * (1 + reach * 0.35);
        const toward = Math.sin(lean - den.angle) * pull;
        const angle = den.angle + toward;
        const start = polar(c, angle, SOMA_RADIUS - 1);
        const end = polar(c, angle + den.bend, len);
        const ctrl = polar(c, angle - den.bend * 0.5, len * 0.55);
        ctx!.strokeStyle = `rgba(${PINK}, ${a * 0.8})`;
        ctx!.lineWidth = 1.3;
        ctx!.beginPath();
        ctx!.moveTo(start.x, start.y);
        ctx!.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
        ctx!.stroke();
        for (const b of den.branches) {
          const from = polar(c, angle + den.bend * b.at, len * b.at);
          line(from, polar(from, b.angle + toward, b.length * (1 + reach * 0.4)), 0.9, a * 0.6);
        }
      }

      // The soma and its nucleus; a ring swells out of it as it fires
      ctx!.fillStyle = `rgba(${PINK}, ${a})`;
      ctx!.beginPath();
      ctx!.arc(c.x, c.y, SOMA_RADIUS + reach, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.fillStyle = `rgba(75, 4, 137, ${a})`; // violet #4b0489
      ctx!.beginPath();
      ctx!.arc(c.x, c.y, 1.8, 0, Math.PI * 2);
      ctx!.fill();
      if (firing) {
        ctx!.strokeStyle = `rgba(${PINK}, ${a * (1 - pulse)})`;
        ctx!.lineWidth = 1;
        ctx!.beginPath();
        ctx!.arc(c.x, c.y, SOMA_RADIUS + 3 + pulse * 14, 0, Math.PI * 2);
        ctx!.stroke();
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
      if (!head) trail = Array.from({ length: AXON_POINTS }, () => ({ ...p }));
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
