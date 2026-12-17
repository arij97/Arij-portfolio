"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn } from "@/lib/utils";
import { APPROACH_INTRO, STEPS } from "./approach-data";
import { RADIUS, STEP_VH, runProgress, settle, wheelPose } from "./track";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Short names for the tabs (the cards carry the full step titles) */
const TAB = (title: string) => title.split(" ")[0]!;

/** One neuron at the top of the wheel's arc, centred over the middle card; its axon NEURON_ARC° of it long */
const NEURON_AT = 0;
const NEURON_ARC = 10;

/**
 * The one grey neuron on the arc (decorative): a cell body with dendrites, and an axon running
 * along the arc (sized from its radius, --R, and its angle, --arc), ending in terminals.
 */
function ArcNeuron({ deg, arc }: { deg: number; arc: number }) {
  return (
    <span
      className="approach-neuron absolute top-0 left-0"
      style={{ "--deg": `${deg}deg`, "--arc": (arc * Math.PI) / 180 } as CSSProperties}
    >
      <svg viewBox="-12 -12 24 24" className="absolute -top-3 -left-3 size-6 overflow-visible">
        <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
          <path d="M0 -3 Q-1 -7 -3 -10 M-1.5 -7 L1 -9" />
          <path d="M-3 1 Q-7 2 -10 5 M-7 2.5 L-9 0" />
          <path d="M2 2.5 Q4 7 3 10 M3.6 6.5 L6.5 8" />
          <path d="M2.6 -1.5 Q6 -4 8 -8" />
        </g>
        <circle r="3" fill="currentColor" />
      </svg>
      <span className="approach-axon absolute top-0 left-1">
        <svg viewBox="0 -5 8 10" className="absolute top-[-5px] -right-2 h-2.5 w-2 overflow-visible">
          <path d="M0 0 L6 -4 M0 0 L7 0 M0 0 L6 4" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        </svg>
      </span>
    </span>
  );
}

/**
 * A card's colours by where it sits: the middle one black, the next step violet (the one accent),
 * the rest light grey. The dark ones keep their colours in both themes (tone-fixed).
 */
function tone(i: number, active: number) {
  if (i === active) return "tone-fixed border-black bg-black text-white";
  if (i === active + 1) return "tone-fixed border-[#4b0489] bg-[#4b0489] text-white";
  return "border-black/10 bg-neutral-200 text-neutral-950";
}

/**
 * Approach: how Arij works, in five steps, as a wheel of cards (after osmo.supply). Tabs on top name
 * the steps, the current one filled black. The cards ride a wide arc: the middle one upright, black
 * and sharp; the others tilted along the curve (never blurred), the next step in violet; one faint grey
 * neuron lies along the arc above them. While the section is pinned the scroll
 * turns the wheel step by step; a tab, a drag or swipe, or the arrow keys turn it straight to a step
 * (by scrolling the page there). The middle card's words come into focus as it lands.
 * Nothing moves on its own. Reduced motion, or no JS: not pinned; the tabs simply swap the card.
 */
export function Approach() {
  const n = STEPS.length;
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState(0);
  const run = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLIElement | null)[]>([]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const ruler = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setPinned(typeof window.matchMedia === "function" && !reduced);
  }, []);

  /** Turn to step k: pinned, by scrolling the page to where it sits in the run; otherwise just swap */
  const go = useCallback(
    (k: number) => {
      const next = clamp(k, 0, n - 1);
      setActive(next);
      const el = run.current;
      if (!pinned || !el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const travel = el.offsetHeight - window.innerHeight;
      try {
        window.scrollTo({ top: top + (travel * next) / (n - 1), behavior: "smooth" });
      } catch {
        // no scrolling (tests): the swap above is enough
      }
    },
    [n, pinned],
  );

  // Pinned: every frame while near the screen, place the cards on the wheel from the scroll
  useEffect(() => {
    if (!pinned) return;
    let disp = 0;
    let cur = -1;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const el = run.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (box.top > vh * 1.2 || box.bottom < -vh * 0.2) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const raw = runProgress(box.top, el.offsetHeight, vh) * (n - 1);
      disp += (settle(raw) - disp) * (1 - Math.exp(-dt * 4)); // a soft follow: smooth turns
      const near = Math.round(raw);
      if (near !== cur) {
        cur = near;
        setActive(near);
      }
      const width = cards.current[0]?.offsetWidth ?? 400;
      // the neuron: on a circle round the wheel's centre (far below the middle card), just above the
      // cards' tops; it stays put while the cards turn
      const r = ruler.current;
      if (r) {
        const R = width * RADIUS;
        r.style.setProperty("--R", `${R.toFixed(1)}px`);
        r.style.top = `${(R - 22).toFixed(1)}px`;
      }
      cards.current.forEach((card, k) => {
        if (!card) return;
        const p = wheelPose(k - disp, width);
        card.style.transform = `translate(-50%, 0) translate(${p.x}px, ${p.y}px) rotate(${p.rotate.toFixed(3)}deg)`;
        card.style.zIndex = String(p.z);
        card.style.opacity = p.shown ? "1" : "0";
      });
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pinned, n]);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, k: number) => {
    const next = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const c = clamp(next, 0, n - 1);
    go(c);
    tabs.current[c]?.focus();
  };
  const onDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, moved: false };
  };
  const onUp = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40) go(active - Math.sign(dx));
  };

  return (
    <section
      id="approach"
      aria-labelledby="approach-heading"
      data-pull={pinned ? "on" : undefined}
      className="tone-light relative z-20 scroll-mt-20 bg-white text-neutral-950"
    >
      {/* Pinned: a tall run; its inner part sticks to the screen while the wheel turns */}
      <div
        ref={run}
        data-testid="approach-run"
        data-pinned={pinned}
        className="relative"
        style={pinned ? { height: `${100 + (n - 1) * STEP_VH}vh` } : undefined}
      >
        <div
          className={cn(
            "grid gap-8 px-4 sm:px-10",
            pinned ? "sticky top-0 h-svh grid-rows-[auto_auto_1fr] overflow-hidden pt-28 pb-6" : "py-24 sm:py-32",
          )}
        >
          <div className="grid justify-items-center gap-3 text-center">
            <p className={cn(label, "text-neutral-600")}>How I work</p>
            <h2
              id="approach-heading"
              className="scroll-focus font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
            >
              Approach
            </h2>
            {/* [DRAFT COPY] */}
            <p className="max-w-[40ch] text-neutral-600">{APPROACH_INTRO}</p>
          </div>

          {/* The tabs: one per step, the current one filled black */}
          <nav aria-label="Steps" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="mx-auto flex w-max gap-1">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <button
                    ref={(el) => {
                      tabs.current[i] = el;
                    }}
                    type="button"
                    aria-pressed={i === active}
                    aria-label={`${TAB(step.title)}: ${step.title}`}
                    onClick={() => go(i)}
                    onKeyDown={(e) => onTabKey(e, i)}
                    className={cn(
                      "flex min-h-11 items-center rounded-full px-4 text-base transition-colors sm:px-5 sm:text-lg",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950",
                      i === active ? "tone-fixed bg-black text-white" : "bg-neutral-200 text-neutral-950 hover:bg-neutral-300",
                    )}
                  >
                    {TAB(step.title)}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* The wheel (pinned) or a simple stack (reduced motion, no JS) */}
          <div
            className={pinned ? "relative min-h-0 touch-pan-y select-none" : ""}
            onPointerDown={pinned ? onDown : undefined}
            onPointerUp={pinned ? onUp : undefined}
          >
            {/* One faint grey neuron along the wheel's arc (decorative) */}
            {pinned && (
              <div
                ref={ruler}
                aria-hidden="true"
                className="approach-ruler pointer-events-none absolute top-0 left-1/2 size-0 text-neutral-950/25"
              >
                <ArcNeuron deg={NEURON_AT} arc={NEURON_ARC} />
              </div>
            )}
            <ol aria-label="How I work" className={pinned ? "relative h-full" : "grid gap-4 md:grid-cols-2 lg:grid-cols-3"}>
              {STEPS.map((step, i) => (
                <li
                  key={step.title}
                  ref={(el) => {
                    cards.current[i] = el;
                  }}
                  data-active={pinned ? String(i === active) : undefined}
                  className={cn(
                    "approach-step",
                    pinned && "absolute top-0 left-1/2 w-[min(28rem,82vw)] will-change-transform",
                  )}
                >
                  <div className={cn("approach-card relative grid gap-4 rounded-[18px] border p-6 sm:p-8", pinned ? tone(i, active) : tone(i, i))}>
                    <div className="flex items-start gap-4">
                      {/* The number, big and pink; rolls in when the step reaches the middle (decorative) */}
                      <span
                        data-station=""
                        aria-hidden="true"
                        className="approach-station shrink-0 overflow-hidden font-display text-5xl leading-[0.8] font-extrabold text-brand [font-stretch:75%] sm:text-6xl"
                      >
                        <span className="approach-roll inline-block">{pad(i + 1)}</span>
                      </span>
                      <h3 className="pt-1 font-display text-3xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-4xl">
                        {step.title}
                      </h3>
                    </div>
                    <p className="approach-words max-w-[46ch] text-lg leading-relaxed">{step.line}</p>
                    <ul aria-label="Where this shows up" className="flex flex-wrap gap-2">
                      {step.proof.map((p, k) => (
                        <li
                          key={p}
                          // Comes into focus one after another when its step reaches the middle (globals.css)
                          style={{ "--i": k } as CSSProperties}
                          className={cn(label, "approach-chip rounded-full border border-current/25 px-2.5 py-1.5 tracking-[0.12em]")}
                        >
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
