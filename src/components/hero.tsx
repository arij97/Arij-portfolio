"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

/** Shared by the real headline and its sharp, clipped copy so they line up exactly. */
const HEADLINE =
  "font-display text-[clamp(4rem,14vw,11rem)] leading-[0.88] font-extrabold tracking-tight text-foreground uppercase [font-stretch:75%]";

const FACTS = [
  "Design Engineer · ClearCompany",
  "Design systems · AI · Accessibility",
  "FR · EN · AR",
];

/**
 * Hero, right after the intro hands off. Intro copy is Arij's own; facts line from the CV.
 * A hollow #ff3b12 square follows the mouse over the headline (decorative, mouse/pen only).
 * While it does, the words blur and only what's inside the square stays sharp: a focus frame.
 */
export function Hero() {
  const wrap = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const pos = useRef({ x: 0, y: 0 });
  const [visible, setVisible] = useState(false);

  // Glide toward the pointer; snap when reduced motion is on.
  useEffect(() => {
    if (!visible) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const k = reduced ? 1 : 0.18;
    let frame = 0;
    const tick = () => {
      pos.current.x += (target.current.x - pos.current.x) * k;
      pos.current.y += (target.current.y - pos.current.y) * k;
      const { x, y } = pos.current;
      if (square.current) {
        square.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
      // Clip the sharp copy to the square, so the words come into focus inside it.
      if (lens.current && square.current && wrap.current) {
        const half = square.current.offsetWidth / 2;
        const { offsetWidth: w, offsetHeight: h } = wrap.current;
        lens.current.style.clipPath = `inset(${y - half}px ${w - x - half}px ${h - y - half}px ${x - half}px)`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  const local = (e: PointerEvent) => {
    const r = wrap.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };
  const isHover = (e: PointerEvent) => e.pointerType === "mouse" || e.pointerType === "pen";

  return (
    <section
      id="hero"
      tabIndex={-1}
      aria-label="Hero"
      className="relative z-20 outline-none flex min-h-svh flex-col justify-end bg-black px-4 pt-28 pb-16 sm:px-10 sm:pb-20"
    >
      {/* A drop of accent shadow on the right, in the empty space: soft, blurred, subtle.
          Out of focus on purpose, so the sharp headline is the focus. Settles in on landing
          (globals.css .hero-drop). The text below is positioned so it draws above it. */}
      <div
        data-testid="hero-drop"
        aria-hidden="true"
        className="hero-drop pointer-events-none absolute inset-0 overflow-hidden"
      />
      {/* w-fit: the hover area is the words themselves, not the empty space beside them */}
      <div ref={wrap} className="relative w-fit">
        <h2
          data-blurred={visible}
          className={cn(
            HEADLINE,
            "transition-[filter] duration-300 motion-reduce:transition-none",
            visible && "blur-[6px]",
          )}
          onPointerEnter={(e) => {
            if (!isHover(e)) return;
            const p = local(e);
            target.current = p;
            pos.current = p; // start under the cursor, then glide
            setVisible(true);
          }}
          onPointerMove={(e) => {
            if (isHover(e)) target.current = local(e);
          }}
          onPointerLeave={() => setVisible(false)}
        >
          {/* The space keeps "blur to" apart for screen readers */}
          From blur{" "}
          <br />
          to focus.
        </h2>
        {/* Sharp copy of the headline, visible only inside the square (visual only) */}
        <div
          ref={lens}
          data-testid="hero-focus"
          data-visible={visible}
          aria-hidden="true"
          className={cn(HEADLINE, "pointer-events-none absolute inset-0", visible ? "opacity-100" : "opacity-0")}
          style={{ clipPath: "inset(100%)" }}
        >
          From blur <br />
          to focus.
        </div>
        {/* Hollow square that follows the cursor over the headline */}
        <span
          ref={square}
          data-testid="hero-square"
          data-visible={visible}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-0 left-0 size-[clamp(2.5rem,8vw,5.5rem)] border-[1.5px] border-brand transition-opacity duration-200",
            visible ? "opacity-100" : "opacity-0",
          )}
        />
      </div>

      {/* Arij's own copy */}
      <div className="relative mt-8 max-w-[60ch] space-y-3 text-base leading-relaxed sm:text-lg">
        <p className="text-foreground">I turn blurred ideas into clear, working experiences.</p>
        <p className="text-muted-foreground">
          I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the
          first pixel to the final build, I make things happen.
        </p>
      </div>

      <ul
        aria-label="At a glance"
        className="relative mt-8 flex flex-col gap-2 font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase sm:flex-row sm:flex-wrap sm:gap-x-8"
      >
        {FACTS.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </section>
  );
}
