"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

const FACTS = [
  "Senior Product Designer · ClearCompany",
  "Design systems · AI · Accessibility",
  "FR · EN · AR",
];

/**
 * Hero, right after the intro hands off. [DRAFT COPY] Copy from Arij's CV and old site.
 * A hollow #ff3b12 square follows the mouse over the headline (decorative, mouse/pen only).
 */
export function Hero() {
  const wrap = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLSpanElement>(null);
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
      if (square.current) {
        square.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0) translate(-50%, -50%)`;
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
      aria-label="Hero"
      className="relative z-20 flex min-h-svh flex-col justify-end bg-black px-4 pt-28 pb-16 sm:px-10 sm:pb-20"
    >
      <div ref={wrap} className="relative">
        <h2
          className="font-display text-[clamp(3.5rem,12vw,8rem)] leading-[0.88] font-extrabold tracking-tight text-foreground uppercase [font-stretch:75%]"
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

      <p className="mt-8 max-w-[60ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
        I&apos;m Arij, a senior product designer. I bring tangled problems into focus: clear systems,
        accessible interfaces. I design it, then I build it.
      </p>

      <ul
        aria-label="At a glance"
        className="mt-8 flex flex-col gap-2 font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase sm:flex-row sm:flex-wrap sm:gap-x-8"
      >
        {FACTS.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </section>
  );
}
