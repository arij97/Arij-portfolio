"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

/** Arrow keys move the square this far (px); with Shift, three times as far. */
const STEP = 16;

type Box = { x: number; y: number; w: number; h: number };

const same = (a: Box, b: Box) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.w - b.w) < 1;

/** A box around some letters: fit the capitals, not the line box. */
function fit(r: DOMRect, base: DOMRect, fs: number): Box {
  const pad = fs * 0.05;
  return { x: r.left - base.left - pad, y: r.top - base.top + fs * 0.03 - pad, w: r.width + pad * 2, h: fs * 0.72 + pad * 2 };
}

/**
 * The hero headline with a movable focus square.
 * The square starts on "FO" with the headline sharp. Moved anywhere, the words outside blur and
 * only what's inside stays sharp. Visitors drag it (mouse, pen, touch) or use the arrow keys;
 * Escape puts it back on "FO". Two squares: a thin frame and a small filled handle.
 * Nothing moves on its own. Decorative copy: screen readers hear the headline once.
 */
export function HeroFocus({
  className,
  hintId,
  children,
}: {
  className: string;
  /** id of the visible hint that says what the square does (read with the control) */
  hintId?: string;
  children: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const h2 = useRef<HTMLHeadingElement>(null);
  const [home, setHome] = useState<Box>({ x: 0, y: 0, w: 0, h: 0 });
  const [box, setBox] = useState<Box>({ x: 0, y: 0, w: 0, h: 0 });
  /** The headline's own size, for the sharp copy's clip */
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ px: number; py: number; bx: number; by: number } | null>(null);


  const moved = !same(box, home);

  // Where "FO" and every word sit
  const measure = useCallback(() => {
    const el = wrap.current;
    const head = h2.current;
    const fo = head?.querySelector<HTMLElement>(".hero-fo");
    if (!el || !head || !fo) return;
    const a = el.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(fo).fontSize) || 0;
    const next = fit(fo.getBoundingClientRect(), a, fs);
    setHome((prev) => {
      // Keep the square on "FO" if it was there
      setBox((b) => (same(b, prev) ? next : b));
      return next;
    });
    setSize({ w: el.offsetWidth, h: el.offsetHeight });
  }, []);
  useLayoutEffect(() => {
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (wrap.current) ro?.observe(wrap.current);
    document.fonts?.ready.then(measure);
    return () => ro?.disconnect();
  }, [measure]);

  /** Keep the square inside the headline (when we know its size). */
  const clamp = useCallback(
    (b: Box): Box => {
      if (!size.w) return b;
      return {
        ...b,
        x: Math.min(size.w - b.w, Math.max(0, b.x)),
        y: Math.min(size.h - b.h, Math.max(0, b.y)),
      };
    },
    [size],
  );

  // Escape anywhere while it's moved puts it back
  useEffect(() => {
    if (!moved) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setBox(home);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moved, home]);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // No capture (unknown pointer): the drag still works while the pointer stays on it
    }
    start.current = { px: e.clientX, py: e.clientY, bx: box.x, by: box.y };
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    if (!s) return;
    setBox((b) => clamp({ ...b, x: s.bx + e.clientX - s.px, y: s.by + e.clientY - s.py }));
  };
  const endDrag = () => {
    start.current = null;
    setDragging(false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const d = e.shiftKey ? STEP * 3 : STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-d, 0],
      ArrowRight: [d, 0],
      ArrowUp: [0, -d],
      ArrowDown: [0, d],
    };
    if (e.key === "Escape") {
      setBox(home);
    } else if (moves[e.key]) {
      const [dx, dy] = moves[e.key]!;
      setBox((b) => clamp({ ...b, x: b.x + dx, y: b.y + dy }));
    } else {
      return;
    }
    e.preventDefault();
  };

  const clip = `inset(${box.y}px ${size.w - box.x - box.w}px ${size.h - box.y - box.h}px ${box.x}px)`;

  return (
    <div ref={wrap} className="hero-focus relative w-fit">
      <h2
        ref={h2}
        data-blurred={moved}
        className={cn(className, "transition-[filter] duration-300 motion-reduce:transition-none", moved && "blur-[0.04em]")}
      >
        {children}
      </h2>
      {/* Sharp copy, shown only inside the square (visual only) */}
      <div
        data-testid="hero-focus"
        data-visible={moved}
        aria-hidden="true"
        className={cn(className, "hero-lens pointer-events-none absolute inset-0", moved ? "opacity-100" : "opacity-0")}
        style={{ clipPath: clip }}
      >
        {children}
      </div>

      {/* The control: covers the frame, at least 44px to grab */}
      <button
        type="button"
        aria-label="Focus square: move it with the arrow keys, Escape to put it back"
        aria-describedby={hintId}
        data-moved={moved}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        onDoubleClick={() => setBox(home)}
        className={cn(
          "hero-square absolute top-0 left-0 z-10 min-h-11 min-w-11 touch-none select-none",
          dragging ? "cursor-grabbing" : "cursor-grab",
          "rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-white",
        )}
        style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` }}
      >
        {/* Square 1: the thin frame */}
        <span data-testid="hero-frame" aria-hidden="true" className="absolute inset-0 border-2 border-brand" />
        {/* Square 2: the small filled handle */}
        <span data-testid="hero-handle" aria-hidden="true" className="absolute -right-1.5 -bottom-1.5 size-3 bg-brand" />
      </button>

    </div>
  );
}
