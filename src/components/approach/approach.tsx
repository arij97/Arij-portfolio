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
import { DuoCard } from "./duo-card";
import { STEP_VH, floatPose, runProgress, settle } from "./track";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Short names for the tabs (the cards carry the full step titles) */
const TAB = (title: string) => title.split(" ")[0]!;

/** The step chain's layout: five cells across a 500-wide strip, an axon between each pair */
const CHAIN_X = [14, 132, 250, 368, 486];

/**
 * The step chain (decorative; the tabs are the real controls): one neuron per step, linked axon to
 * cell, above the wheel. Steps already walked are lit pink, axon and all; the current one fires (a
 * ring swells out of it); the ones ahead stay grey. Turning the wheel, the pink runs down the axon
 * to the next cell as it lights (globals.css .approach-chain).
 */
function StepChain({ active, n }: { active: number; n: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 500 28"
      className="approach-chain pointer-events-none absolute -top-8 left-1/2 h-7 w-[min(30rem,88%)] -translate-x-1/2 overflow-visible"
    >
      {CHAIN_X.slice(0, n).map((x, i) => {
        const state =
          i < active ? "passed" : i === active ? "current" : "ahead";
        const next = CHAIN_X[i + 1];
        return (
          <g key={x} data-state={state} className="approach-chain-cell">
            {next !== undefined && i < n - 1 && (
              <g>
                {/* the axon: grey, with a pink copy that fills along it once this step is walked */}
                <path
                  d={`M${x + 6} 14 L${next - 10} 14`}
                  className="approach-chain-axon"
                />
                <path
                  d={`M${x + 6} 14 L${next - 10} 14`}
                  pathLength={1}
                  className="approach-chain-signal"
                />
                {[0.25, 0.45, 0.65].map((t) => (
                  <line
                    key={t}
                    x1={x + 6 + (next - x - 16) * t - 5}
                    x2={x + 6 + (next - x - 16) * t + 5}
                    y1={14}
                    y2={14}
                    className="approach-chain-bead"
                  />
                ))}
                {/* terminals meeting the next cell */}
                <path
                  d={`M${next - 10} 14 l-5 -4 M${next - 10} 14 l-5 4`}
                  className="approach-chain-axon"
                />
              </g>
            )}
            {/* dendrites */}
            <path
              d={`M${x} 14 l-6 -8 M${x} 14 l-8 3 M${x} 14 l-2 9 M${x} 14 l5 -9 M${x - 3} 7 l-4 -2`}
              className="approach-chain-axon"
            />
            <circle cx={x} cy={14} r={4.5} className="approach-chain-soma" />
            <circle cx={x} cy={14} r={4.5} className="approach-chain-ring" />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * A card's colours by where it sits: the middle one black, the next step violet (the one accent),
 * the rest a clear, light grey. The dark ones keep their colours in both themes (tone-fixed).
 */
function tone(i: number, active: number) {
  if (i === active) return "tone-fixed border-black bg-black text-white";
  if (i === active + 1)
    return "tone-fixed border-[#4b0489] bg-[#4b0489] text-white";
  return "border-black/15 bg-neutral-100 text-neutral-950";
}

/**
 * Approach: how Arij works, in five steps, as a row of floating cards. Tabs on top name
 * the steps, the current one filled black. The cards float side by side: the middle one lifted, black
 * with the deepest shadow; the others lower, smaller and slightly tilted (never blurred), the next
 * step in violet, the rest a clear light grey. Sharp corners. Above them a chain of five neurons, one
 * per step, lights up pink as the row moves. While the section is pinned the scroll floats the row
 * along step by step; a tab, a drag or swipe, or the arrow keys move it straight to a step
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
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  /** Duo cards (they open like a book) where there's room for the spread: 640px and wider */
  const [wide, setWide] = useState(false);
  const [openStep, setOpenStep] = useState<number | null>(null);
  const spreads = useRef<number[]>(STEPS.map(() => 0));
  /** the last press was a swipe: the click that follows it isn't a toggle */
  const swiped = useRef(false);
  const duo = pinned && wide;

  useEffect(() => {
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setPinned(typeof window.matchMedia === "function" && !reduced);
    const mq = window.matchMedia?.("(min-width: 640px)");
    if (!mq) return;
    const read = () => setWide(mq.matches);
    read();
    mq.addEventListener?.("change", read);
    return () => mq.removeEventListener?.("change", read);
  }, []);

  // a card only stays open while it's the step in the middle
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- closing follows the step changing
    setOpenStep((o) => (o === null || o === active ? o : null));
  }, [active]);

  const onSpread = useCallback((i: number, s: number) => {
    spreads.current[i] = s;
  }, []);
  /** The card (or its Open button): a card off to the side comes to the middle; the middle one opens or folds */
  const toggle = (i: number) => {
    if (swiped.current) {
      swiped.current = false; // that was a swipe, not a click
      return;
    }
    if (i !== active) {
      go(i);
      return;
    }
    setOpenStep((o) => (o === i ? null : i));
  };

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
        window.scrollTo({
          top: top + (travel * next) / (n - 1),
          behavior: "smooth",
        });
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
      cards.current.forEach((card, k) => {
        if (!card) return;
        const p = floatPose(k - disp, width);
        // an open card is two leaves wide: the cards either side move over to make room
        let room = 0;
        spreads.current.forEach((sp, j) => {
          if (j !== k && sp > 0) room += Math.sign(k - j) * sp * width * 0.64;
        });
        const tilt = spreads.current[k]! > 0 ? 0 : p.rotate; // an open card lies flat
        card.style.transform = `translate(-50%, 0) translate(${(p.x + room).toFixed(1)}px, ${p.y}px) rotate(${tilt.toFixed(3)}deg) scale(${p.scale})`;
        card.style.setProperty("--lift", p.lift.toFixed(3));
        card.style.zIndex = String(p.z);
        card.style.opacity = p.shown ? "1" : "0";
      });
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pinned, n]);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, k: number) => {
    const next = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: n - 1 }[
      e.key
    ];
    if (next === undefined) return;
    e.preventDefault();
    const c = clamp(next, 0, n - 1);
    go(c);
    tabs.current[c]?.focus();
  };
  const onDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, moved: false };
    swiped.current = false;
  };
  const onUp = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40) {
      swiped.current = true;
      go(active - Math.sign(dx));
    }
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
            pinned
              ? "sticky top-0 h-svh grid-rows-[auto_auto_1fr] overflow-hidden pt-28 pb-6"
              : "py-24 sm:py-32",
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
          <nav
            aria-label="Steps"
            className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
          >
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
                      i === active
                        ? "tone-fixed bg-black text-white"
                        : "border border-black/15 bg-neutral-100 text-neutral-950 hover:bg-neutral-200",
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
            {/* The step chain: a neuron per step, lighting up as the wheel turns (decorative) */}
            {pinned && <StepChain active={active} n={n} />}
            <ol
              aria-label="How I work"
              className={
                pinned
                  ? "relative h-full"
                  : "grid gap-4 md:grid-cols-2 lg:grid-cols-3"
              }
              style={
                duo
                  ? ({
                      "--half": "min(18rem, calc((100vw - 32px) / 2))",
                    } as CSSProperties)
                  : undefined
              }
            >
              {STEPS.map((step, i) => (
                <li
                  key={step.title}
                  ref={(el) => {
                    cards.current[i] = el;
                  }}
                  data-active={pinned ? String(i === active) : undefined}
                  className={cn(
                    "approach-step",
                    pinned && "absolute top-0 left-1/2 will-change-transform",
                    pinned && (duo ? "w-[var(--half)]" : "w-[min(28rem,82vw)]"),
                  )}
                >
                  {duo ? (
                    <DuoCard
                      step={step}
                      i={i}
                      cover={tone(i, active)}
                      open={openStep === i}
                      onToggle={() => toggle(i)}
                      onSpread={onSpread}
                    />
                  ) : (
                    <div
                      className={cn(
                        "approach-card relative grid gap-4 rounded-none border p-6 sm:p-8",
                        pinned ? tone(i, active) : tone(i, i),
                      )}
                    >
                      <div className="flex items-start gap-4">
                        {/* The number, big and pink; rolls in when the step reaches the middle (decorative) */}
                        <span
                          data-station=""
                          aria-hidden="true"
                          className="approach-station shrink-0 overflow-hidden font-display text-5xl leading-[0.8] font-extrabold text-brand [font-stretch:75%] sm:text-6xl"
                        >
                          <span className="approach-roll inline-block">
                            {pad(i + 1)}
                          </span>
                        </span>
                        <h3 className="pt-1 font-display text-3xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-4xl">
                          {step.title}
                        </h3>
                      </div>
                      <p className="approach-words max-w-[46ch] text-lg leading-relaxed">
                        {step.line}
                      </p>
                      <ul
                        aria-label="Where this shows up"
                        className="flex flex-wrap gap-2"
                      >
                        {step.proof.map((p, k) => (
                          <li
                            key={p}
                            // Comes into focus one after another when its step reaches the middle (globals.css)
                            style={{ "--i": k } as CSSProperties}
                            className={cn(
                              label,
                              "approach-chip rounded-full border border-current/25 px-2.5 py-1.5 tracking-[0.12em]",
                            )}
                          >
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
