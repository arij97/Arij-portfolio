"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A heading with a focus frame: a hollow #f0251d square follows the mouse over the words.
 * While it does, the words blur and only what's inside the square stays sharp.
 * Decorative and mouse/pen only: touch never blurs, screen readers hear the heading once.
 * Used by the hero headline and the Recommendations heading.
 */
export function FocusHeading({
  id,
  className,
  squareClassName = "size-[clamp(2.5rem,8vw,5.5rem)]",
  testIdPrefix,
  children,
}: {
  id?: string;
  /** Type styles, shared by the real heading and its sharp copy so they line up exactly */
  className: string;
  squareClassName?: string;
  /** Test ids become `${prefix}-square` and `${prefix}-focus` */
  testIdPrefix: string;
  children: ReactNode;
}) {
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
    // w-fit: the hover area is the words themselves, not the empty space beside them
    <div ref={wrap} className="relative w-fit">
      <h2
        id={id}
        data-blurred={visible}
        className={cn(className, "transition-[filter] duration-300 motion-reduce:transition-none", visible && "blur-[6px]")}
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
        {children}
      </h2>
      {/* Sharp copy of the heading, visible only inside the square (visual only) */}
      <div
        ref={lens}
        data-testid={`${testIdPrefix}-focus`}
        data-visible={visible}
        aria-hidden="true"
        className={cn(className, "pointer-events-none absolute inset-0", visible ? "opacity-100" : "opacity-0")}
        style={{ clipPath: "inset(100%)" }}
      >
        {children}
      </div>
      {/* Hollow square that follows the cursor over the heading */}
      <span
        ref={square}
        data-testid={`${testIdPrefix}-square`}
        data-visible={visible}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 border-[1.5px] border-brand transition-opacity duration-200",
          squareClassName,
          visible ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
