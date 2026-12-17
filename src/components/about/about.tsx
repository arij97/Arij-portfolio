"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import {
  HEADLINE,
  HIGHLIGHTS,
  INTRO,
  LABEL,
  NODES,
  PHILOSOPHY,
  PORTRAIT,
  STAMP,
  STATS,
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

/** Left column: the label, the headline (words coming into focus one by one), the intro, the highlights */
function Words() {
  const head = useRef<HTMLDivElement>(null);
  const focus = useComesIntoFocus(head);
  const list = useRef<HTMLOListElement>(null);
  const listFocus = useComesIntoFocus(list);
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
      <div className="grid gap-3">
        <p className={cn(label, "text-neutral-600")}>Career highlights</p>
        <ol ref={list} data-focus={listFocus} aria-label="Career highlights" className="grid">
          {HIGHLIGHTS.map((h, i) => (
            <li
              key={h.org}
              style={{ "--i": i } as CSSProperties}
              className="about-highlight grid gap-1 border-t border-black/15 py-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-6"
            >
              <div className="grid gap-0.5">
                <span className={cn(display, "text-2xl leading-none")}>{h.org}</span>
                <span className={cn(label, "text-[11px] text-neutral-600")}>{h.role}</span>
              </div>
              {/* [DRAFT COPY] */}
              <p className="text-neutral-700">{h.line}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/**
 * Right column: the mind map, with Arij's portrait as its core. Four nodes sit round the photo,
 * joined to it by neural links that draw themselves in. Choosing a node (hover, focus, click, or
 * the arrow keys) sends a red pulse along its link and shows its note under the photo. The nodes
 * lean a little with the mouse (parallax). Nothing moves on its own except the portrait's lens.
 */
function MindMap() {
  const map = useRef<HTMLDivElement>(null);
  const focus = useComesIntoFocus(map);
  const [active, setActive] = useState(0);
  /** Bumped on every choice, so the pulse plays again */
  const [pulse, setPulse] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const choose = (i: number) => {
    if (i === active) return;
    setActive(i);
    setPulse((p) => p + 1);
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = NODES.length;
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const k = (next + n) % n;
    choose(k);
    buttons.current[k]?.focus();
  };
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    e.currentTarget.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const node = NODES[active]!;

  return (
    <div className="grid content-start gap-6">
      <div
        ref={map}
        data-focus={focus}
        data-testid="about-map"
        onPointerMove={lean}
        onPointerLeave={(e) => {
          e.currentTarget.style.setProperty("--px", "0");
          e.currentTarget.style.setProperty("--py", "0");
        }}
        className="about-map relative mx-auto aspect-[4/5] w-full max-w-lg"
      >
        {/* The neural links (decorative), from the photo out to each node */}
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          {NODES.map((n, i) => (
            <g key={n.key}>
              <path
                d={link(n.x, n.y)}
                pathLength={1}
                vectorEffect="non-scaling-stroke"
                className={cn("about-link fill-none stroke-neutral-950/25", i === active && "stroke-neutral-950/60")}
                style={{ "--i": i } as CSSProperties}
              />
              {i === active && (
                <path key={pulse} d={link(n.x, n.y)} pathLength={1} vectorEffect="non-scaling-stroke" className="about-pulse fill-none stroke-brand" />
              )}
            </g>
          ))}
        </svg>

        {/* The core: the portrait with its focus lens and stamp */}
        <div className="about-core absolute top-1/2 left-1/2 w-[56%] -translate-x-1/2 -translate-y-1/2">
          <FocusPhoto />
          {/* On the photo's left edge, clear of the four nodes */}
          <Stamp className="top-[38%] -left-12 sm:-left-14" />
        </div>

        {/* The four nodes */}
        {NODES.map((n, i) => (
          <button
            key={n.key}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            aria-pressed={i === active}
            aria-controls="about-node-note"
            onClick={() => choose(i)}
            onMouseEnter={() => choose(i)}
            onFocus={() => choose(i)}
            onKeyDown={(e) => onKey(e, i)}
            data-active={i === active}
            className={cn(
              "about-node absolute z-10 flex min-h-11 items-center gap-2 border px-3 py-2 text-left",
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950",
              i === active ? "border-neutral-950 bg-neutral-950 text-neutral-50" : "border-black/20 bg-neutral-50 text-neutral-950",
            )}
            // anchored in proportion to its place, so a node never runs off the map; --d: parallax depth
            style={{ left: `${n.x}%`, top: `${n.y}%`, "--ax": `-${n.x}%`, "--d": 6 + i * 3 } as CSSProperties}
          >
            <span aria-hidden="true" className={cn("size-2 shrink-0", i === active ? "bg-brand" : "bg-neutral-950/40")} />
            <span className="grid">
              <span aria-hidden="true" className={cn(label, "text-[10px]", i === active ? "text-neutral-50/70" : "text-neutral-600")}>
                {pad(i + 1)}
              </span>
              <span className={cn(display, "text-base leading-none sm:text-lg")}>{n.title}</span>
            </span>
          </button>
        ))}
      </div>

      {/* The chosen node's note */}
      <div id="about-node-note" aria-live="polite" className="mx-auto w-full max-w-lg">
        <div key={node.key} className="wheel-panel-in grid gap-1.5 border-l-[3px] border-brand pl-4">
          <p className={cn(label, "text-neutral-600")}>
            {pad(active + 1)} · {node.title}
          </p>
          {/* [DRAFT COPY] */}
          <p className="leading-relaxed text-neutral-950">{node.text}</p>
        </div>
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

function NumberCard({ stat, i, focus }: { stat: (typeof STATS)[number]; i: number; focus: "in" | "out" | undefined }) {
  const n = useCountUp(stat.value, focus);
  return (
    <li
      onPointerMove={tilt}
      onPointerLeave={untilt}
      style={{ "--i": PHILOSOPHY.length + i } as CSSProperties}
      className={cn("about-card grid aspect-[4/5] content-between border p-5", NUMBER_CARD)}
    >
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
    </li>
  );
}

/**
 * The cards: the three philosophy statements and three numbers, one row of six. As the row comes
 * into view they slide in from the right one after another, each docking against the one before
 * (one wave), and each card's number and words rise into place as it lands. A card leans toward
 * the mouse. Reduced motion: the cards are simply there.
 */
function Cards() {
  const row = useRef<HTMLOListElement>(null);
  const focus = useComesIntoFocus(row);
  return (
    <div className="grid gap-4">
      <p className={cn(label, "text-neutral-600")}>How I think, in short</p>
      <ol ref={row} data-focus={focus} aria-label="In short" className="about-cards grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {PHILOSOPHY.map((s, i) => (
          <li
            key={s.accent}
            onPointerMove={tilt}
            onPointerLeave={untilt}
            style={{ "--i": i } as CSSProperties}
            className={cn("about-card grid aspect-[4/5] content-between border p-5", CARD_TONES[i])}
          >
            <span aria-hidden="true" className={cn(label, "about-card-rise opacity-80")}>
              {pad(i + 1)}
            </span>
            <span className={cn(display, "about-card-rise text-2xl leading-[0.95] sm:text-3xl")}>
              {s.before} {s.accent}
            </span>
          </li>
        ))}
        {STATS.map((s, i) => (
          <NumberCard key={s.label} stat={s} i={i} focus={focus} />
        ))}
      </ol>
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
