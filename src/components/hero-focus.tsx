"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

/** Arrow keys move the square this far (px); with Shift, three times as far. */
const STEP = 16;
/** One agent's turn (ms): reach the handle, drag the square, let go, rest. */
const TURN = { reach: 1000, drag: 1200, rest: 1800 };
/** After a visitor last touched the square, the agents wait this long (ms) */
const WAIT = 6000;

type Box = { x: number; y: number; w: number; h: number };
type Pt = { x: number; y: number };

/** The agents: who they are and their colours (pastels; label text passes AA on each). */
const AGENTS = [
  { name: "Arij", bg: "#ff6b9d", fg: "#0a0a0a" },
  { name: "Claude", bg: "#6fb1ff", fg: "#0a0a0a" },
  { name: "Cursor", bg: "#ff9ebb", fg: "#0a0a0a" },
  { name: "Codex", bg: "#2f6fc9", fg: "#ffffff" },
] as const;

const same = (a: Box, b: Box) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.w - b.w) < 1;

/** A box around some letters: fit the capitals, not the line box. */
function fit(r: DOMRect, base: DOMRect, fs: number): Box {
  const pad = fs * 0.05;
  return { x: r.left - base.left - pad, y: r.top - base.top + fs * 0.03 - pad, w: r.width + pad * 2, h: fs * 0.72 + pad * 2 };
}

/** Every word of the headline as a box (words split across elements, like "fo|cus.", stay whole). */
function measureWords(h2: HTMLElement, base: DOMRect, fs: number): Box[] {
  const nodes: { node: Text; start: number }[] = [];
  let text = "";
  const walker = document.createTreeWalker(h2, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    nodes.push({ node: n as Text, start: text.length });
    text += n.textContent ?? "";
  }
  const at = (i: number) => {
    const hit = [...nodes].reverse().find((x) => x.start <= i)!;
    return { node: hit.node, offset: i - hit.start };
  };
  const boxes: Box[] = [];
  for (const m of text.matchAll(/\S+/g)) {
    const range = document.createRange();
    if (typeof range.getBoundingClientRect !== "function") break; // no layout (tests)
    const a = at(m.index!);
    const b = at(m.index! + m[0].length);
    range.setStart(a.node, a.offset);
    range.setEnd(b.node, b.offset);
    const r = range.getBoundingClientRect();
    if (r.width) boxes.push(fit(r, base, fs));
  }
  return boxes;
}

/** A cursor arrow with a name tag (decorative). */
function AgentCursor({ agent, at, grab, i }: { agent: (typeof AGENTS)[number]; at: Pt; grab: boolean; i: number }) {
  return (
    <span
      className="hero-agent absolute top-0 left-0"
      data-grab={grab || undefined}
      style={{ transform: `translate(${at.x}px, ${at.y}px)`, "--i": i } as CSSProperties}
    >
      <svg viewBox="0 0 16 16" className="size-5 drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]" style={{ fill: agent.bg }}>
        <path d="M1 1 L14 7 L8 8.5 L5.5 14.5 Z" stroke="#0a0a0a" strokeWidth="0.8" strokeLinejoin="round" />
      </svg>
      <span
        className="absolute top-5 left-4 rounded-sm px-2 py-0.5 font-sans text-xs font-semibold whitespace-nowrap normal-case"
        style={{ background: agent.bg, color: agent.fg }}
      >
        {agent.name}
      </span>
    </span>
  );
}

/**
 * The hero headline with a movable focus square, and agents who move it.
 * The square starts on "FO" with the headline sharp. Moved anywhere, the words outside blur and
 * only what's inside stays sharp. Visitors drag it (mouse, pen, touch) or use the arrow keys;
 * Escape puts it back on "FO". Two squares: a thin frame and a small filled handle.
 * Agents (Arij, Claude, Cursor, Codex: labelled cursors, like people sharing a design file) take
 * turns: one glides to the handle, drags the square onto another word, lets go. When a visitor
 * takes the square they step back and wait; a Pause button stops them (they move on their own).
 * Decorative: screen readers hear the headline once. Reduced motion: no agents.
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
  const [words, setWords] = useState<Box[]>([]);
  /** The headline's own size, for the sharp copy's clip */
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const [gliding, setGliding] = useState(false);
  const start = useRef<{ px: number; py: number; bx: number; by: number } | null>(null);

  const [motionOk, setMotionOk] = useState(false);
  const [paused, setPaused] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [agents, setAgents] = useState<Pt[]>(AGENTS.map(() => ({ x: 0, y: 0 })));
  const [grabbing, setGrabbing] = useState<number | null>(null);
  const waitTimer = useRef<number | undefined>(undefined);
  const boxRef = useRef(box);
  useEffect(() => {
    boxRef.current = box;
  }, [box]);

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
    setWords(measureWords(head, a, fs));
    setSize({ w: el.offsetWidth, h: el.offsetHeight });
  }, []);
  useLayoutEffect(() => {
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (wrap.current) ro?.observe(wrap.current);
    document.fonts?.ready.then(measure);
    return () => ro?.disconnect();
  }, [measure]);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setMotionOk(typeof window.matchMedia === "function" && !reduced);
  }, []);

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

  /** A visitor touched the square: the agents step back, and come back later */
  const visitorTookOver = () => {
    setWaiting(true);
    setGrabbing(null);
    setGliding(false);
    window.clearTimeout(waitTimer.current);
    waitTimer.current = window.setTimeout(() => setWaiting(false), WAIT);
  };
  useEffect(() => () => window.clearTimeout(waitTimer.current), []);

  // Escape anywhere while it's moved puts it back
  useEffect(() => {
    if (!moved) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setBox(home);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moved, home]);

  // The agents' turns
  const active = motionOk && !paused && !waiting && words.length > 1;
  useEffect(() => {
    if (!active || !size.w) return;
    let turn = 0;
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const spots = (): Pt[] =>
      AGENTS.map((_, k) => ({
        // Inside the headline's width, leaving room for the name tag
        x: Math.min(size.w - 72, Math.max(0, size.w * (0.04 + 0.26 * k) + (Math.random() - 0.5) * 40)),
        y: k % 2 ? size.h + 18 : -36 + (Math.random() - 0.5) * 20,
      }));
    const play = () => {
      const i = turn % AGENTS.length;
      const now = boxRef.current;
      const choices = words.filter((w) => !same(w, now));
      const target = turn % 4 === 3 ? home : choices[Math.floor(Math.random() * choices.length)]!;
      turn += 1;
      // Everyone drifts; the one whose turn it is reaches for the handle
      setAgents(() => {
        const s = spots();
        s[i] = { x: now.x + now.w - 4, y: now.y + now.h - 4 };
        return s;
      });
      later(TURN.reach, () => {
        // Grab and drag
        setGrabbing(i);
        setGliding(true);
        setBox(target);
        setAgents((a) => a.map((p, k) => (k === i ? { x: target.x + target.w - 4, y: target.y + target.h - 4 } : p)));
      });
      later(TURN.reach + TURN.drag, () => {
        // Let go and step away
        setGrabbing(null);
        setGliding(false);
        setAgents((a) => a.map((p, k) => (k === i ? { x: p.x + 28, y: p.y + 36 } : p)));
      });
      later(TURN.reach + TURN.drag + TURN.rest, play);
    };
    // Start from around the headline
    later(0, () => setAgents(spots()));
    later(900, play);
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [active, size.w, size.h, words, home]);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // No capture (unknown pointer): the drag still works while the pointer stays on it
    }
    visitorTookOver();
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
      visitorTookOver();
      setBox((b) => clamp({ ...b, x: b.x + dx, y: b.y + dy }));
    } else {
      return;
    }
    e.preventDefault();
  };

  const clip = `inset(${box.y}px ${size.w - box.x - box.w}px ${size.h - box.y - box.h}px ${box.x}px)`;
  const state = paused ? "paused" : waiting ? "waiting" : "playing";

  return (
    <div ref={wrap} className={cn("hero-focus relative w-fit", gliding && "is-gliding")}>
      {/* A selection frame around the headline, like a layer selected in a design file (decorative) */}
      <span data-testid="hero-selection" aria-hidden="true" className="hero-selection pointer-events-none absolute -inset-x-3 -inset-y-2 border border-dashed sm:-inset-x-5 sm:-inset-y-3">
        {["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-bottom-1 -right-1", "-top-1 left-1/2 -translate-x-1/2", "-bottom-1 left-1/2 -translate-x-1/2"].map((pos) => (
          <span key={pos} className={cn("absolute size-2 border bg-background", pos)} />
        ))}
      </span>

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

      {motionOk && (
        <>
          {/* The agents (decorative) */}
          <div data-testid="hero-agents" data-state={state} aria-hidden="true" className="hero-agents pointer-events-none absolute inset-0 z-20">
            {AGENTS.map((a, i) => (
              <AgentCursor key={a.name} agent={a} at={agents[i]!} grab={grabbing === i} i={i} />
            ))}
          </div>
          {/* They move on their own, so they can be paused (WCAG 2.2.2) */}
          <button
            type="button"
            aria-pressed={paused}
            aria-label="Pause agents"
            onClick={() => setPaused((p) => !p)}
            className="absolute -top-14 -right-3 z-20 flex min-h-11 items-center gap-2 rounded-full px-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:-right-5"
          >
            {/* Same words either way (the pressed state says which), so the spoken name matches */}
            <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
            <span aria-hidden="true">Pause agents</span>
          </button>
        </>
      )}
    </div>
  );
}
