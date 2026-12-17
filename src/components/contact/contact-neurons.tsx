"use client";

import { useEffect, useRef } from "react";
import { drift, linkAlpha, links, makeField, nearest, type FieldNeuron } from "./neuron-field";

const GREY = "255, 255, 255"; // on black, at low opacity: a soft grey
const PINK = "255, 0, 69"; // #ff0045, for signals only
const REACH = 170; // px: neurons closer than this link up
const SIGNAL_MS = 1100; // a signal's run along a link
const SIGNAL_EVERY = 1400; // ms between new signals, on average

type Signal = { a: number; b: number; born: number };

/**
 * Let's talk background: grey neurons drifting very slowly over the black, linking up when they
 * come close; now and then a pink signal runs along a link. Moving the mouse near one makes it fire.
 * Decorative (aria-hidden, never catches clicks). Runs only while on screen and not paused; with
 * reduced motion it's drawn once, still.
 */
export function ContactNeurons({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    pausedRef.current = paused;
    wake.current();
  }, [paused]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;

    let w = 0;
    let h = 0;
    let field: FieldNeuron[] = [];
    let signals: Signal[] = [];
    const fired = new Map<number, number>(); // neuron → when it fired
    let visible = false;
    let frame = 0;
    let last = performance.now();
    let nextSignal = last + 600;

    const size = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.round(box.width);
      const nh = Math.round(box.height);
      canvas.width = Math.round(nw * dpr);
      canvas.height = Math.round(nh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (nw !== w || nh !== h || field.length === 0) field = makeField(nw, nh);
      w = nw;
      h = nh;
      signals = [];
    };

    const fire = (i: number, now: number) => {
      if ((fired.get(i) ?? -Infinity) > now - 900) return;
      fired.set(i, now);
      for (const [a, b] of links(field, REACH)) {
        if (a === i) signals.push({ a, b, born: now });
        else if (b === i) signals.push({ a: b, b: a, born: now });
      }
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      const pairs = links(field, REACH);
      // links: faint axons, slightly curved
      for (const [a, b] of pairs) {
        const p = field[a]!;
        const q = field[b]!;
        const al = linkAlpha(Math.hypot(p.x - q.x, p.y - q.y), REACH);
        ctx.strokeStyle = `rgba(${GREY}, ${0.16 * al})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo((p.x + q.x) / 2 + (q.y - p.y) * 0.12, (p.y + q.y) / 2 - (q.x - p.x) * 0.12, q.x, q.y);
        ctx.stroke();
      }
      // neurons: a cell body and its dendrites
      field.forEach((n, i) => {
        const f = (now - (fired.get(i) ?? -Infinity)) / 700;
        const hot = f >= 0 && f < 1 ? 1 - f : 0;
        ctx.strokeStyle = `rgba(${GREY}, ${0.28 + hot * 0.3})`;
        ctx.lineWidth = 1;
        for (const d of n.dendrites) {
          const ang = d.angle + n.rot;
          const len = d.length * (1 + hot * 0.25);
          const ex = n.x + Math.cos(ang) * len;
          const ey = n.y + Math.sin(ang) * len;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(ex, ey);
          const mx = n.x + Math.cos(ang) * len * 0.6;
          const my = n.y + Math.sin(ang) * len * 0.6;
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + Math.cos(ang + d.fork) * len * 0.4, my + Math.sin(ang + d.fork) * len * 0.4);
          ctx.stroke();
        }
        ctx.fillStyle = hot > 0 ? `rgba(${PINK}, ${0.5 + hot * 0.5})` : `rgba(${GREY}, 0.45)`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
        if (hot > 0) {
          ctx.strokeStyle = `rgba(${PINK}, ${hot * 0.6})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 4 + f * 16, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      // signals: a pink point running along a link
      signals = signals.filter((s) => now - s.born < SIGNAL_MS);
      for (const s of signals) {
        const p = field[s.a];
        const q = field[s.b];
        if (!p || !q) continue;
        const t = (now - s.born) / SIGNAL_MS;
        const e = t * t * (3 - 2 * t);
        const cx = (p.x + q.x) / 2 + (q.y - p.y) * 0.12 * (s.a < s.b ? 1 : -1);
        const cy = (p.y + q.y) / 2 - (q.x - p.x) * 0.12 * (s.a < s.b ? 1 : -1);
        const x = (1 - e) * (1 - e) * p.x + 2 * (1 - e) * e * cx + e * e * q.x;
        const y = (1 - e) * (1 - e) * p.y + 2 * (1 - e) * e * cy + e * e * q.y;
        ctx.fillStyle = `rgba(${PINK}, ${0.9 * Math.sin(Math.PI * t)})`;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      return pairs;
    };

    const running = () => visible && !pausedRef.current && !reduced;
    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      drift(field, dt, w, h);
      const pairs = draw(now);
      if (now > nextSignal && pairs.length) {
        const [a, b] = pairs[Math.floor(Math.random() * pairs.length)]!;
        signals.push(Math.random() < 0.5 ? { a, b, born: now } : { a: b, b: a, born: now });
        nextSignal = now + SIGNAL_EVERY * (0.6 + Math.random() * 0.8);
      }
      if (running()) frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame || !running()) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (running()) start();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    size();
    draw(performance.now()); // the still frame (reduced motion, paused, or before it's seen)

    const io =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(([entry]) => {
            visible = !!entry?.isIntersecting;
            wake.current();
          })
        : null;
    io?.observe(canvas);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => (size(), draw(performance.now()))) : null;
    ro?.observe(canvas);

    // The mouse near a neuron makes it fire (listening on the section, as the canvas ignores the pointer)
    const host = canvas.parentElement;
    const onMove = (e: PointerEvent) => {
      if (!running() || e.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      const i = nearest(field, e.clientX - box.left, e.clientY - box.top, 60);
      if (i >= 0) fire(i, performance.now());
    };
    if (!reduced) host?.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
      io?.disconnect();
      ro?.disconnect();
      host?.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      data-testid="contact-neurons"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 block h-full w-full"
    />
  );
}
