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

/**
 * The hero headline with a movable focus square. It starts on "FO" (the .hero-fo span in the
 * children) with the headline sharp. Drag it (mouse, pen or touch) or move it with the arrow
 * keys: the words outside blur and only what's inside stays sharp. Escape puts it back on "FO".
 * Two squares: a thin frame, and a small filled handle on its corner. A visible hint under the
 * headline says what it does (hintId).
 * Screen readers hear the headline once; the sharp copy and the squares are visual only.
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
  const [home, setHome] = useState<Box>({ x: 0, y: 0, w: 0, h: 0 });
  /** The headline's own size, for the sharp copy's clip */
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const moved = off.x !== 0 || off.y !== 0;

  // Where "FO" sits: the square's home
  const measure = useCallback(() => {
    const el = wrap.current;
    const fo = el?.querySelector<HTMLElement>("h2 .hero-fo");
    if (!el || !fo) return;
    const a = el.getBoundingClientRect();
    const b = fo.getBoundingClientRect();
    // Fit the letters, not the line box: capitals fill about the top 0.74em of the 0.86em line
    const fs = parseFloat(getComputedStyle(fo).fontSize) || 0;
    const pad = fs * 0.05;
    setHome({
      x: b.left - a.left - pad,
      y: b.top - a.top + fs * 0.03 - pad,
      w: b.width + pad * 2,
      h: fs * 0.72 + pad * 2,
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
    (x: number, y: number) => {
      if (!size.w) return { x, y };
      const minX = -home.x;
      const maxX = size.w - home.x - home.w;
      const minY = -home.y;
      const maxY = size.h - home.y - home.h;
      return { x: Math.min(maxX, Math.max(minX, x)), y: Math.min(maxY, Math.max(minY, y)) };
    },
    [home, size],
  );

  // Escape anywhere while it's moved puts it back (also on the square itself, below)
  useEffect(() => {
    if (!moved) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOff({ x: 0, y: 0 });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moved]);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // No capture (unknown pointer): the drag still works while the pointer stays on it
    }
    start.current = { px: e.clientX, py: e.clientY, ox: off.x, oy: off.y };
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    if (!s) return;
    setOff(clamp(s.ox + e.clientX - s.px, s.oy + e.clientY - s.py));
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
      setOff({ x: 0, y: 0 });
    } else if (moves[e.key]) {
      const [dx, dy] = moves[e.key]!;
      setOff((o) => clamp(o.x + dx, o.y + dy));
    } else {
      return;
    }
    e.preventDefault();
  };

  const box = { x: home.x + off.x, y: home.y + off.y, w: home.w, h: home.h };
  const clip = `inset(${box.y}px ${size.w - box.x - box.w}px ${size.h - box.y - box.h}px ${box.x}px)`;

  return (
    <div ref={wrap} className="relative w-fit">
      <h2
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
        className={cn(className, "pointer-events-none absolute inset-0", moved ? "opacity-100" : "opacity-0")}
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
        onDoubleClick={() => setOff({ x: 0, y: 0 })}
        className={cn(
          "absolute top-0 left-0 min-h-11 min-w-11 touch-none select-none",
          dragging ? "cursor-grabbing" : "cursor-grab",
          "rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-white",
        )}
        style={{
          width: box.w,
          height: box.h,
          transform: `translate(${box.x}px, ${box.y}px)`,
        }}
      >
        {/* Square 1: the thin frame */}
        <span data-testid="hero-frame" aria-hidden="true" className="absolute inset-0 border-2 border-brand" />
        {/* Square 2: the small filled handle */}
        <span
          data-testid="hero-handle"
          aria-hidden="true"
          className="absolute -right-1.5 -bottom-1.5 size-3 bg-brand transition-transform group-hover:scale-125"
        />
      </button>
    </div>
  );
}
