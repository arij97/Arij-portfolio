"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import {
  CARDS_DONE,
  CARDS_HINT,
  DONE,
  HEADLINE,
  HIGHLIGHTS,
  HINT,
  INTRO,
  LABEL,
  NODES,
  PHILOSOPHY,
  PORTRAIT,
  STAMP,
  STATS,
  type Building,
} from "./about-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const display = "font-display font-extrabold uppercase [font-stretch:75%]";
const pad = (v: number) => String(v).padStart(2, "0");

/** "**bold**" in the copy becomes <strong> */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("**").map((part, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-neutral-950">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * Counts up from 0 once the numbers come into view. With no JS, or reduced motion, it's simply
 * the real value (never stuck at 0): it only animates after having been "out" of view.
 */
function useCountUp(target: number, focus: "in" | "out" | undefined) {
  const [n, setN] = useState(target);
  const wasOut = useRef(false);
  useEffect(() => {
    if (focus === "out") {
      wasOut.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset before counting up, after mount
      setN(0);
      return;
    }
    if (focus !== "in" || !wasOut.current) return;
    let frame = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1200);
      setN(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [focus, target]);
  return n;
}

/** Round stamp with text around it, slowly rotating (decorative). */
function Stamp({ className }: { className?: string }) {
  return (
    <div
      data-testid="about-stamp"
      aria-hidden="true"
      className={cn("about-stamp absolute grid size-24 place-items-center rounded-full bg-brand-soft text-black sm:size-28", className)}
    >
      <svg viewBox="0 0 100 100" className="about-stamp-text size-full">
        <defs>
          <path id="about-stamp-circle" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
        </defs>
        <text className="fill-black font-mono text-[9px] font-medium uppercase">
          {/* Fitted exactly once around the ring (circumference of r=37 ≈ 232) */}
          <textPath href="#about-stamp-circle" textLength="230" lengthAdjust="spacing">
            {STAMP}
          </textPath>
        </text>
      </svg>
      <span className="absolute size-2.5 bg-black" />
    </div>
  );
}

/**
 * Portrait with a focus lens: the photo sits soft and black and white; inside a red square it's
 * sharp and in colour. The square drifts on its own and follows a mouse when there is one
 * (the hero's focus square, on the photo). Reduced motion: no lens, the photo simply sharp.
 */
function FocusPhoto() {
  const frame = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLSpanElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    if (reduced) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setOn(true);
    const el = frame.current;
    if (!el) return;
    let visible = true;
    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting))
        : null;
    io?.observe(el);
    const pos = { x: 0, y: 0 };
    let started = false;
    let raf = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible || !lens.current || !square.current) return;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const s = t / 1000;
      // Idle drift around the face and shoulders; a mouse takes over when it's on the photo
      const target = pointer.current ?? {
        x: w * (0.5 + 0.28 * Math.sin(s * 0.55)),
        y: h * (0.36 + 0.2 * Math.sin(s * 0.42)),
      };
      if (!started) {
        Object.assign(pos, target);
        started = true;
      }
      pos.x += (target.x - pos.x) * 0.12;
      pos.y += (target.y - pos.y) * 0.12;
      const half = square.current.offsetWidth / 2;
      square.current.style.transform = `translate3d(${pos.x - half}px, ${pos.y - half}px, 0)`;
      lens.current.style.clipPath = `inset(${pos.y - half}px ${w - pos.x - half}px ${h - pos.y - half}px ${pos.x - half}px)`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, []);

  const track = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    const r = frame.current?.getBoundingClientRect();
    if (r) pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div
      ref={frame}
      data-lens={on ? "on" : "off"}
      className="about-photo relative aspect-[1240/1610] overflow-hidden bg-neutral-300"
      onPointerMove={track}
      onPointerLeave={() => (pointer.current = null)}
    >
      {/* Base: soft black and white while the lens runs (globals.css [data-lens="on"]) */}
      <Image src={PORTRAIT.src} alt={PORTRAIT.alt} fill sizes="(min-width: 768px) 28rem, 100vw" className="about-photo-base object-cover" />
      {/* Sharp colour copy, clipped to the square (visual only) */}
      <div
        ref={lens}
        data-testid="about-photo-lens"
        data-on={on}
        aria-hidden="true"
        className={cn("absolute inset-0", on ? "block" : "hidden")}
        style={{ clipPath: "inset(100%)" }}
      >
        <Image src={PORTRAIT.src} alt="" fill sizes="(min-width: 768px) 28rem, 100vw" className="object-cover" />
      </div>
      <span
        ref={square}
        data-testid="about-photo-square"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 aspect-square w-[38%] border-2 border-brand",
          on ? "block" : "hidden",
        )}
      />
    </div>
  );
}

/** A gentle curve from the portrait's middle (50, 50) out to a node, bowing to one side (viewBox 0..100). */
function link(x: number, y: number) {
  const mx = (50 + x) / 2;
  const my = (50 + y) / 2;
  const bow = 6;
  const len = Math.hypot(x - 50, y - 50) || 1;
  const cx = mx + (-(y - 50) / len) * bow;
  const cy = my + ((x - 50) / len) * bow;
  return `M50 50 Q${cx.toFixed(2)} ${cy.toFixed(2)} ${x} ${y}`;
}

/**
 * One building of the career town (decorative: its button carries the name), as simple as can be:
 * an outlined block, a door, and a few windows in two columns. Avidia's has a small phone on its
 * front (the HR mobile app); today's has a pink flag.
 */
function BuildingArt({ shape, height, now }: { shape: Building; height: number; now?: boolean }) {
  const w = 50;
  const top = 160 - height; // the street is at y = 160
  const floors = Math.max(1, Math.floor((height - 34) / 16));
  return (
    <svg viewBox={`0 -20 ${w} 182`} width={w} height={182} aria-hidden="true" className="town-art block overflow-visible">
      <path d={`M4 160 V${top} H${w - 4} V160`} />
      {now && <path d={`M${w / 2} ${top} V${top - 16} L${w / 2 + 12} ${top - 11} L${w / 2} ${top - 6}`} className="town-flag" />}
      {shape === "phone" ? (
        <>
          <rect x={w / 2 - 7} y={top + 10} width={14} height={24} rx={2} className="town-window" />
          <path d={`M${w / 2 - 2} ${top + 30} H${w / 2 + 2}`} />
        </>
      ) : (
        Array.from({ length: floors * 2 }, (_, k) => (
          <rect
            key={k}
            x={k % 2 === 0 ? 14 : w - 20}
            y={top + 10 + Math.floor(k / 2) * 16}
            width={6}
            height={7}
            className="town-window"
          />
        ))
      )}
      <rect x={w / 2 - 4} y={148} width={8} height={12} />
    </svg>
  );
}

/**
 * Career highlights as a small town (after the list it replaces): a street line, and one building
 * per company standing on it, in Arij's order, each a plain outlined block with a few windows; the
 * taller, the longer Arij was there; a pink flag on today's. As it comes into view the street draws
 * in and the buildings rise one after another. Choosing one (hover, focus, click, or the arrow keys
 * along the street) lights its windows pink, slides the focus square along the street to it, and
 * shows its note: company, role, dates and a line. Phones: the street scrolls sideways in its own strip.
 * Reduced motion: drawn, no rise.
 */
function CareerTown() {
  const town = useRef<HTMLDivElement>(null);
  const focus = useComesIntoFocus(town);
  const [active, setActive] = useState(HIGHLIGHTS.length - 1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [mark, setMark] = useState<number | null>(null);

  // where the focus square sits on the street: under the chosen building's middle
  useEffect(() => {
    const place = () => {
      const b = buttons.current[active];
      const street = b?.closest("ol");
      if (!b || !street) return;
      // measured against the street itself (the buildings' own boxes move as they rise)
      const r = b.getBoundingClientRect();
      setMark(r.left - street.getBoundingClientRect().left + r.width / 2);
    };
    place();
    // re-measure when the street changes size (window resizes, web fonts arriving)
    const street = buttons.current[0]?.closest("ol");
    const ro = typeof ResizeObserver === "function" && street ? new ResizeObserver(place) : null;
    if (ro && street) ro.observe(street);
    window.addEventListener("resize", place);
    document.fonts?.ready.then(place).catch(() => {});
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [active]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = HIGHLIGHTS.length;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const k = Math.min(n - 1, Math.max(0, next));
    setActive(k);
    buttons.current[k]?.focus();
  };
  const h = HIGHLIGHTS[active]!;

  return (
    <div className="grid gap-4">
      <p className={cn(label, "text-neutral-600")}>Career highlights · a walk through town</p>
      <div ref={town} data-focus={focus} className="town -mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        <ol aria-label="Career highlights" className="relative flex min-w-max items-end gap-1 pt-6">
          {HIGHLIGHTS.map((b, i) => (
            <li key={b.key} style={{ "--i": i } as CSSProperties} className="town-building">
              <button
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                aria-pressed={i === active}
                aria-controls="town-note"
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                data-active={i === active}
                className="town-button grid justify-items-center gap-2 px-1 pb-1 text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
              >
                <BuildingArt shape={b.shape} height={b.height} now={b.now} />
                <span className={cn(label, "flex h-[26px] max-w-[11ch] items-start justify-center text-center text-[10px] leading-tight tracking-[0.12em]")}>{b.org}</span>
              </button>
            </li>
          ))}
          {/* the street, and the focus square riding it (decorative) */}
          <li aria-hidden="true" className="town-street pointer-events-none absolute inset-x-0 bottom-[40px] h-px bg-neutral-950" />
          {mark !== null && (
            <li
              aria-hidden="true"
              className="town-mark pointer-events-none absolute bottom-[35px] size-[11px] -translate-x-1/2 border-2 border-brand bg-neutral-100"
              style={{ left: mark }}
            />
          )}
        </ol>
      </div>

      {/* The chosen building's note */}
      <div id="town-note" aria-live="polite">
        <div key={h.key} className="wheel-panel-in grid gap-3 border-l-[3px] border-brand pl-4">
          <div className="grid gap-1">
            <p className={cn(display, "text-2xl leading-none")}>{h.org}</p>
            <p className={cn(label, "text-[11px] text-neutral-600")}>
              {h.role}
              {h.dates && ` · ${h.dates}`}
            </p>
            {/* [DRAFT COPY] */}
            <p className="mt-1 max-w-[52ch] text-neutral-700">{h.line}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Left column: the label, the headline (words coming into focus one by one), the intro, the highlights */
function Words() {
  const head = useRef<HTMLDivElement>(null);
  const focus = useComesIntoFocus(head);
  return (
    <div className="grid content-start gap-10">
      <div ref={head} data-focus={focus} className="grid gap-3">
        <p className={cn(label, "text-neutral-600")}>{LABEL}</p>
        <h2 id="about-heading" className={cn(display, "text-5xl leading-[0.9] sm:text-7xl")}>
          <span className="sr-only">{HEADLINE.map((w) => w.text).join(" ")}</span>
          <span aria-hidden="true">
            {HEADLINE.map((w, i) => (
              <span key={w.text}>
                <span className={cn("about-word inline-block", w.accent && "text-brand")} style={{ "--i": i } as CSSProperties}>
                  {w.text}
                </span>
                {i < HEADLINE.length - 1 ? " " : ""}
              </span>
            ))}
          </span>
        </h2>
      </div>
      {/* [DRAFT COPY] */}
      <p className="about-line max-w-[48ch] text-lg leading-relaxed text-neutral-800 sm:text-xl">
        <Rich text={INTRO} />
      </p>
      <CareerTown />
    </div>
  );
}

/** Percent position of a pointer inside an element */
function pct(e: { clientX: number; clientY: number }, el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
}

/**
 * Right column: "how I think" as a small game. Arij's portrait is the core; four neurons sit round
 * it, not yet connected (only faint dotted guides). Click a neuron, or drag from the photo to it,
 * and an axon grows out to it, a red pulse fires along it and its note shows under the photo. A
 * counter tracks the network; with all four connected a pulse runs round every link and a closing
 * line appears, with Reset. Every neuron is a real button (keyboard: Tab or the arrow keys to move,
 * Enter or Space to connect), and the count is announced. The neurons lean a little with the mouse.
 * Nothing moves on its own except the portrait's lens. Reduced motion: links appear without growing.
 */
function MindMap() {
  const map = useRef<HTMLDivElement>(null);
  const focus = useComesIntoFocus(map);
  const [linked, setLinked] = useState<boolean[]>(() => NODES.map(() => false));
  /** The neuron whose note shows (the last one connected or chosen) */
  const [shown, setShown] = useState<number | null>(null);
  /** Bumped on every connection, so the pulse plays again */
  const [pulse, setPulse] = useState(0);
  /** Dragging from the photo: where the growing axon's tip is (% of the map) */
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const count = linked.filter(Boolean).length;
  const complete = count === NODES.length;

  const connect = (i: number) => {
    setShown(i);
    setPulse((p) => p + 1);
    setLinked((l) => (l[i] ? l : l.map((v, k) => v || k === i)));
  };
  const reset = () => {
    setLinked(NODES.map(() => false));
    setShown(null);
    buttons.current[0]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = NODES.length;
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    buttons.current[(next + n) % n]?.focus();
  };
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (drag && map.current) setDrag(pct(e, map.current));
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    e.currentTarget.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!map.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag(pct(e, map.current));
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    setDrag(null);
    const hit = document.elementFromPoint?.(e.clientX, e.clientY)?.closest<HTMLElement>("[data-node]");
    if (hit) connect(Number(hit.dataset.node));
  };
  const note = shown === null ? null : NODES[shown]!;

  return (
    <div className="grid content-start gap-6">
      <div className="mx-auto flex w-full max-w-lg flex-wrap items-center justify-between gap-3">
        {/* [DRAFT COPY] */}
        <p className={cn(label, "text-neutral-600")}>How I think · connect the neurons</p>
        <p role="status" className={cn(label, "flex items-center gap-2 text-neutral-950")}>
          <span aria-hidden="true" className="flex gap-1">
            {NODES.map((n, i) => (
              <span key={n.key} className={cn("size-2", linked[i] ? "bg-brand" : "bg-neutral-950/20")} />
            ))}
          </span>
          {count} of {NODES.length} connected
        </p>
      </div>

      <div
        ref={map}
        data-focus={focus}
        data-complete={complete}
        data-testid="about-map"
        onPointerMove={lean}
        onPointerUp={endDrag}
        onPointerCancel={() => setDrag(null)}
        onPointerLeave={(e) => {
          e.currentTarget.style.setProperty("--px", "0");
          e.currentTarget.style.setProperty("--py", "0");
        }}
        className="about-map relative mx-auto aspect-[4/5] w-full max-w-lg"
      >
        {/* The links (decorative): a faint dotted guide to each neuron; a solid axon once connected */}
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          {NODES.map((n, i) => (
            <g key={n.key}>
              <path d={link(n.x, n.y)} pathLength={60} vectorEffect="non-scaling-stroke" className="about-guide fill-none stroke-neutral-950/30" />
              <path
                d={link(n.x, n.y)}
                pathLength={1}
                vectorEffect="non-scaling-stroke"
                data-linked={linked[i]}
                className="about-link fill-none stroke-neutral-950/70"
              />
              {linked[i] && (i === shown || complete) && (
                <path
                  key={`${pulse}-${complete}`}
                  d={link(n.x, n.y)}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                  className="about-pulse fill-none stroke-brand"
                  style={{ "--i": complete ? i : 0 } as CSSProperties}
                />
              )}
            </g>
          ))}
          {drag && (
            <line x1={50} y1={50} x2={drag.x} y2={drag.y} vectorEffect="non-scaling-stroke" className="about-drag stroke-brand" />
          )}
        </svg>

        {/* The core: the portrait (drag from it to a neuron), with its focus lens and stamp */}
        <div
          onPointerDown={startDrag}
          className="about-core absolute top-1/2 left-1/2 w-[56%] -translate-x-1/2 -translate-y-1/2 cursor-crosshair touch-pan-y"
        >
          <FocusPhoto />
          <Stamp className="top-[38%] -left-12 sm:-left-14" />
        </div>

        {/* The four neurons */}
        {NODES.map((n, i) => (
          <button
            key={n.key}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            data-node={i}
            aria-pressed={linked[i]}
            aria-label={`${n.title}${linked[i] ? ", connected" : ", connect"}`}
            aria-controls="about-node-note"
            onClick={() => connect(i)}
            onKeyDown={(e) => onKey(e, i)}
            data-active={linked[i]}
            className={cn(
              "about-node absolute z-10 flex min-h-11 items-center gap-2 border px-3 py-2 text-left",
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950",
              linked[i] ? "border-neutral-950 bg-neutral-950 text-neutral-50" : "border-dashed border-black/35 bg-neutral-50 text-neutral-950",
            )}
            // anchored in proportion to its place, so a neuron never runs off the map; --d: parallax depth
            style={{ left: `${n.x}%`, top: `${n.y}%`, "--ax": `-${n.x}%`, "--d": 6 + i * 3 } as CSSProperties}
          >
            {/* the neuron's cell: grey and waiting, pink once connected */}
            <span aria-hidden="true" className={cn("about-cell relative size-3 shrink-0 rounded-full", linked[i] ? "bg-brand" : "bg-neutral-950/35")} />
            <span className="grid">
              <span aria-hidden="true" className={cn(label, "text-[10px]", linked[i] ? "text-neutral-50/70" : "text-neutral-600")}>
                {pad(i + 1)}
              </span>
              <span className={cn(display, "text-base leading-none sm:text-lg")}>{n.title}</span>
            </span>
          </button>
        ))}
      </div>

      {/* The note: the hint, the last neuron connected, or the whole network */}
      <div id="about-node-note" aria-live="polite" className="mx-auto w-full max-w-lg">
        {complete ? (
          <div key="done" className="wheel-panel-in grid gap-3 border-l-[3px] border-brand pl-4">
            <p className={cn(label, "text-brand")}>Network complete</p>
            {/* [DRAFT COPY] */}
            <p className="leading-relaxed text-neutral-950">{DONE}</p>
            <button
              type="button"
              onClick={reset}
              className={cn(
                label,
                "inline-flex min-h-11 w-fit items-center gap-2 border border-neutral-950 px-4 transition-colors hover:bg-neutral-950 hover:text-neutral-50",
                "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950",
              )}
            >
              <span aria-hidden="true">↺</span> Reset
            </button>
          </div>
        ) : note ? (
          <div key={note.key} className="wheel-panel-in grid gap-1.5 border-l-[3px] border-brand pl-4">
            <p className={cn(label, "text-neutral-600")}>
              {pad(shown! + 1)} · {note.title}
            </p>
            {/* [DRAFT COPY] */}
            <p className="leading-relaxed text-neutral-950">{note.text}</p>
          </div>
        ) : (
          <p className="border-l-[3px] border-neutral-950/20 pl-4 leading-relaxed text-neutral-700">{HINT}</p>
        )}
      </div>
    </div>
  );
}

/** Card colours, in order: black, pink (black text), violet (white text), then white for the numbers */
// tone-fixed: these keep their own colours in both themes (the theme swap would flip black and white)
const CARD_TONES = [
  "tone-fixed bg-black text-white border-black",
  "tone-fixed bg-[#ff0045] text-black border-[#ff0045]",
  "tone-fixed bg-[#4b0489] text-white border-[#4b0489]",
] as const;
const NUMBER_CARD = "bg-neutral-50 text-neutral-950 border-black/15";

/** Mouse over a card: it leans toward the pointer (CSS variables; globals.css .about-card) */
function tilt(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--ry", `${(((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(2)}deg`);
  e.currentTarget.style.setProperty("--rx", `${(-((e.clientY - r.top) / r.height - 0.5) * 10).toFixed(2)}deg`);
}
function untilt(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty("--ry", "0deg");
  e.currentTarget.style.setProperty("--rx", "0deg");
}

/** The back of every card: black, a dotted frame, a small pink neuron, its number (decorative) */
function CardBack({ n }: { n: number }) {
  return (
    <span aria-hidden="true" className="about-face about-face-back tone-fixed relative grid place-items-center border border-black bg-black p-5 text-white">
      <span className={cn(label, "absolute top-5 left-5 text-white/70")}>{pad(n)}</span>
      <svg viewBox="-20 -20 40 40" className="size-16 overflow-visible text-[#ff0045]">
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <path d="M0 -4 Q-2 -11 -5 -16 M-2.5 -11 L1.5 -14" />
          <path d="M-4 1 Q-11 2 -16 6 M-11 3 L-14 -1" />
          <path d="M3 3.5 Q6 10 5 16 M5.6 10 L10 12" />
          <path d="M3.6 -2 Q10 -6 13 -13" />
          <path d="M4 1 L18 2" strokeDasharray="3 2.5" />
        </g>
        <circle r="4.5" fill="currentColor" />
      </svg>
      <span className={cn(label, "absolute right-5 bottom-5 text-white/70")}>Flip</span>
    </span>
  );
}

/** What a card says, read as its name once it's flipped */
const cardText = (i: number) => {
  if (i < PHILOSOPHY.length) return `${PHILOSOPHY[i]!.before} ${PHILOSOPHY[i]!.accent}`;
  const s = STATS[i - PHILOSOPHY.length]!;
  return `${s.value}${s.suffix} ${s.label}`;
};

/** One card of the hand: a button that flips it over. Before JS (or without it) it's simply face up. */
function HandCard({
  i,
  ready,
  flipped,
  onFlip,
  children,
  tone,
}: {
  i: number;
  ready: boolean;
  flipped: boolean;
  onFlip: () => void;
  children: ReactNode;
  tone: string;
}) {
  const front = (
    <span className={cn("about-face about-face-front grid content-between border p-5", tone)}>{children}</span>
  );
  return (
    <li onPointerMove={tilt} onPointerLeave={untilt} style={{ "--i": i } as CSSProperties} className="about-card aspect-[4/5]">
      {ready ? (
        <button
          type="button"
          aria-pressed={flipped}
          aria-label={flipped ? cardText(i) : `Card ${i + 1}, flip to reveal`}
          onClick={onFlip}
          data-flipped={flipped}
          className="about-flip block size-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950"
        >
          <span className="about-flip-inner grid size-full">
            {front}
            <CardBack n={i + 1} />
          </span>
        </button>
      ) : (
        <span className="grid size-full">{front}</span>
      )}
    </li>
  );
}

function NumberFace({ stat, i, flipped, ready }: { stat: (typeof STATS)[number]; i: number; flipped: boolean; ready: boolean }) {
  // counts up as the card is turned face up; the real value without JS
  const n = useCountUp(stat.value, ready ? (flipped ? "in" : "out") : undefined);
  return (
    <>
      <span aria-hidden="true" className={cn(label, "about-card-rise opacity-70")}>
        {pad(PHILOSOPHY.length + i + 1)}
      </span>
      <span className="grid gap-1 overflow-hidden">
        <span className={cn(display, "about-card-rise text-5xl leading-none tabular-nums sm:text-6xl")}>
          {n}
          {stat.suffix}
        </span>
        <span className={cn(label, "about-card-rise text-[11px] text-neutral-600")}>{stat.label}</span>
      </span>
    </>
  );
}

/**
 * The cards, as a small game: the three philosophy statements and three numbers are dealt face
 * down as a hand of six (as the row comes into view they slide in one after another). Click or tap a
 * card to flip it over; a counter tracks the hand, and with all six face up a closing line and
 * "Deal again" appear (they turn back face down one after another). A card leans toward the mouse.
 * Each card is a real button, named for what it shows; the counter is announced. Reduced motion: a
 * fade instead of the flip. No JS: all six simply face up.
 */
function Cards() {
  const row = useRef<HTMLOListElement>(null);
  const focus = useComesIntoFocus(row);
  const total = PHILOSOPHY.length + STATS.length;
  const [ready, setReady] = useState(false);
  const [flipped, setFlipped] = useState<boolean[]>(() => Array.from({ length: total }, () => false));
  const [dealing, setDealing] = useState(false);
  const count = flipped.filter(Boolean).length;
  const done = ready && count === total;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dealt face down only once JS runs
    setReady(true);
  }, []);

  const flip = (i: number) => setFlipped((f) => f.map((v, k) => (k === i ? !v : v)));
  const deal = () => {
    setDealing(true);
    setFlipped((f) => f.map(() => false));
    window.setTimeout(() => setDealing(false), 1200);
    row.current?.querySelector<HTMLButtonElement>("button")?.focus();
  };

  return (
    <div className="grid gap-4">
      {/* [DRAFT COPY] */}
      <h3 className={cn(display, "text-4xl leading-[0.9] sm:text-5xl")}>
        Let&apos;s play a card game<span className="text-brand">?</span>
      </h3>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={cn(label, "text-neutral-600")}>How I think, in short</p>
        {ready && (
          <p role="status" className={cn(label, "flex items-center gap-2 text-neutral-950")}>
            <span aria-hidden="true" className="flex gap-1">
              {flipped.map((f, k) => (
                <span key={k} className={cn("size-2", f ? "bg-brand" : "bg-neutral-950/20")} />
              ))}
            </span>
            {count} of {total} flipped
          </p>
        )}
      </div>
      {/* [DRAFT COPY] */}
      {ready && !done && <p className="text-neutral-700">{CARDS_HINT}</p>}
      <ol
        ref={row}
        data-focus={focus}
        data-dealing={dealing}
        aria-label="In short"
        className="about-cards grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
      >
        {PHILOSOPHY.map((s, i) => (
          <HandCard key={s.accent} i={i} ready={ready} flipped={flipped[i]!} onFlip={() => flip(i)} tone={CARD_TONES[i]!}>
            <span aria-hidden="true" className={cn(label, "about-card-rise opacity-80")}>
              {pad(i + 1)}
            </span>
            <span className={cn(display, "about-card-rise text-2xl leading-[0.95] sm:text-3xl")}>
              {s.before} {s.accent}
            </span>
          </HandCard>
        ))}
        {STATS.map((s, k) => {
          const i = PHILOSOPHY.length + k;
          return (
            <HandCard key={s.label} i={i} ready={ready} flipped={flipped[i]!} onFlip={() => flip(i)} tone={NUMBER_CARD}>
              <NumberFace stat={s} i={k} flipped={flipped[i]!} ready={ready} />
            </HandCard>
          );
        })}
      </ol>
      {done && (
        <div className="wheel-panel-in flex flex-wrap items-center gap-4 border-l-[3px] border-brand pl-4">
          {/* [DRAFT COPY] */}
          <p className="text-neutral-950">{CARDS_DONE}</p>
          <button
            type="button"
            onClick={deal}
            className={cn(
              label,
              "inline-flex min-h-11 items-center gap-2 border border-neutral-950 px-4 transition-colors hover:bg-neutral-950 hover:text-neutral-50",
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950",
            )}
          >
            <span aria-hidden="true">↺</span> Deal again
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * About me: "Designing for the human mind", at the same scale as the rest of the page. Two columns:
 * the words on the left (headline, intro, career highlights), Arij and the neurons on the right
 * (her portrait as the core of a mind map: Human behavior, Perception, Design, Technology). Below,
 * a wave of six cards: the three philosophy statements and three numbers.
 * Reduced motion: everything sharp and still, links drawn, no pulses, no wave.
 */
export function About() {
  return (
    <section
      id="about"
      aria-label="About me"
      className="tone-light relative z-20 grid scroll-mt-20 gap-20 overflow-hidden bg-neutral-100 px-4 py-24 text-neutral-950 sm:px-10 sm:py-32"
    >
      <div className="grid gap-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        {/* Phones: Arij and the neurons first */}
        <div className="md:order-2">
          <MindMap />
        </div>
        <div className="md:order-1">
          <Words />
        </div>
      </div>
      <Cards />
    </section>
  );
}
