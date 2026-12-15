"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { arrivePose, cardArrival, pullFrame } from "@/components/intro/focus-pull";
import { pullClock } from "@/components/intro/pull-clock";
import { Constellation } from "@/components/skills/constellation";
import { AREAS } from "@/components/skills/skills-data";

const pad = (v: number) => String(v).padStart(2, "0");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Scroll distance per card (in viewport heights) while the fan is pinned */
const STEP_VH = 40;

/** 0..1 progress of the pinned run, from its top (px, relative to the screen). */
export function runProgress(
  top: number,
  height: number,
  viewport: number,
): number {
  const run = height - viewport;
  return run <= 0 ? 0 : clamp(-top / run, 0, 1);
}

/** Rests on each card for a moment, then glides to the next (in card units). */
export function settle(x: number): number {
  const i = Math.floor(x);
  const f = clamp((x - i - 0.1) / 0.8, 0, 1); // a short rest, then a long, soft glide
  return i + f * f * (3 - 2 * f);
}

/**
 * Where a card sits in the fan, `offset` cards away from the middle one: spread sideways (in % of
 * a card's width), dipping on an arc, tilting away, a little smaller and out of focus (blur → focus).
 */
export function fanPose(offset: number) {
  const off = Math.min(2, Math.abs(offset));
  return {
    x: offset * 82,
    y: offset * offset * 6,
    rotate: offset * 7,
    scale: 1 - Math.min(1, off) * 0.12,
    blur: off * 1.2,
    z: 10 - Math.round(off * 2),
    shown: Math.abs(offset) <= 2,
  };
}

/**
 * The card in the middle, tilted toward the pointer (px, py from -1 to 1 across the card): it leans
 * a few degrees, and the light sheen sits where the pointer is (in % of the card).
 */
export function tiltPose(px: number, py: number) {
  const x = clamp(px, -1, 1);
  const y = clamp(py, -1, 1);
  return { rx: -y * 6, ry: x * 8, sx: 50 + x * 40, sy: 50 + y * 40 };
}

/**
 * The five things Arij does, as a fan of cards in the hero (the old Skills wheel, without the
 * word). Like the wheel, it's pinned while you scroll past and turns card by card with the scroll:
 * the middle card upright, sharp and lit pink, the others tilting away out of focus. Clicking a
 * card, swiping, or the arrow keys (it's a set of tabs) scroll it to that card. The card in the
 * middle shows a quiet line underneath, announced politely. Nothing moves on its own.
 * On arrival, while the intro's focus pull plays (pullClock), the cards come into the fan from
 * scattered and soft, middle first, "What I do" drifts in behind, and the caption rises last.
 * Tactile: under the mouse the middle card leans toward the pointer with a soft sheen, side cards
 * lift a little (globals.css .fan-card), and "What I do" slides against the turn (parallax).
 * Reduced motion: not pinned; the cards just switch (and there's no intro, tilt or parallax).
 */
export function HeroCards() {
  const n = AREAS.length;
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const run = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const ghost = useRef<HTMLParagraphElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  /** Mouse over the middle card: where (-1..1 across it), or off */
  const pointer = useRef({ x: 0, y: 0, on: false });

  useEffect(() => {
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setPinned(typeof window.matchMedia === "function" && !reduced);
  }, []);

  /** Choose card k: pinned, scroll the page to where it's centred; otherwise just switch. */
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
        // No scrolling (tests): the switch above is enough
      }
    },
    [n, pinned],
  );

  // Pinned: every frame while near the screen, turn the fan from the scroll position
  useEffect(() => {
    if (!pinned) return;
    let disp = 0;
    let cur = -1;
    let last = performance.now();
    let frame = 0;
    let arriving = false;
    /** The middle card's tilt, eased toward the pointer (or back to flat) */
    const tilt = { x: 0, y: 0, sheen: 0 };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const el = run.current;
      if (!el) return;
      // The intro's focus pull: seconds in, or null once it's over (or never played)
      const intro = pullClock.elapsed(now);
      if (intro !== null) {
        arriving = true;
        const f = pullFrame(intro);
        const g = ghost.current;
        if (g) {
          // Slower and further back than the cards: parallax
          g.style.opacity = String(f.ghost);
          g.style.transform = `translateY(${((1 - f.ghost) * 8).toFixed(2)}vh) scale(${(1.06 - 0.06 * f.ghost).toFixed(3)})`;
        }
        const c = caption.current;
        if (c) {
          c.style.opacity = String(f.caption);
          c.style.transform = `translateY(${((1 - f.caption) * 12).toFixed(1)}px)`;
        }
      } else if (arriving) {
        // Over (or skipped): hand the ghost and caption back to their own styles
        arriving = false;
        for (const n of [ghost.current, caption.current]) {
          n?.style.removeProperty("opacity");
          n?.style.removeProperty("transform");
        }
      }
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (box.top > vh * 1.2 || box.bottom < -vh * 0.2) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const raw = runProgress(box.top, el.offsetHeight, vh) * (n - 1);
      disp += (settle(raw) - disp) * (1 - Math.exp(-dt * 5.5)); // softer follow: smoother turns
      const near = Math.round(raw);
      if (near !== cur) {
        cur = near;
        setActive(near);
      }
      // "What I do" slides the other way as the fan turns: a slower layer behind (parallax)
      const g = ghost.current;
      if (g && intro === null) g.style.transform = `translateX(${(-disp * 2.5).toFixed(2)}vw)`;
      // The middle card leans toward the pointer; eased, so it settles back when the pointer leaves
      const ease = 1 - Math.exp(-dt * 8);
      const hover = pointer.current;
      tilt.x += ((hover.on ? hover.x : 0) - tilt.x) * ease;
      tilt.y += ((hover.on ? hover.y : 0) - tilt.y) * ease;
      tilt.sheen += ((hover.on ? 1 : 0) - tilt.sheen) * ease;
      const t = tiltPose(tilt.x, tilt.y);
      cards.current.forEach((card, k) => {
        if (!card) return;
        const offset = k - disp;
        const p = fanPose(offset);
        // Arriving: still scattered wider, lower, smaller and softer, middle card first
        const a = intro === null ? null : arrivePose(cardArrival(intro, offset), offset);
        const x = p.x * (a?.spread ?? 1);
        const y = p.y + (a?.y ?? 0);
        const scale = p.scale * (a?.scale ?? 1);
        const blur = p.blur + (a?.blur ?? 0);
        const middle = k === near && Math.abs(offset) < 0.5;
        const lean = middle
          ? ` perspective(900px) rotateX(${t.rx.toFixed(2)}deg) rotateY(${t.ry.toFixed(2)}deg)`
          : "";
        card.style.transform = `translateX(-50%) translate(${x.toFixed(2)}%, ${y.toFixed(2)}%) rotate(${p.rotate.toFixed(2)}deg) scale(${scale.toFixed(3)})${lean}`;
        card.style.setProperty("--sheen", middle ? tilt.sheen.toFixed(3) : "0");
        if (middle) {
          card.style.setProperty("--sx", `${t.sx.toFixed(1)}%`);
          card.style.setProperty("--sy", `${t.sy.toFixed(1)}%`);
        }
        card.style.filter =
          blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none";
        card.style.zIndex = String(p.z);
        card.style.opacity = p.shown ? String(a?.opacity ?? 1) : "0";
        card.style.pointerEvents = p.shown ? "" : "none";
      });
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pinned, n]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, k: number) => {
    const next = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: n - 1 }[
      e.key
    ];
    if (next === undefined) return;
    e.preventDefault();
    const c = Math.max(0, Math.min(n - 1, next));
    go(c);
    cards.current[c]?.focus();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, moved: false };
  };
  /** Mouse only: where the pointer is over the middle card, for its tilt and sheen */
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = cards.current[active]?.getBoundingClientRect();
    if (!r || !r.width) return;
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = ((e.clientY - r.top) / r.height) * 2 - 1;
    pointer.current = { x, y, on: Math.abs(x) <= 1 && Math.abs(y) <= 1 };
  };
  const onPointerLeave = () => {
    pointer.current = { ...pointer.current, on: false };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40) {
      d.moved = true;
      go(active - Math.sign(dx));
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    // A swipe isn't a click on the card under it
    if (drag.current?.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
    drag.current = null;
  };

  const area = AREAS[active]!;

  return (
    // Pinned: a tall run; its inner part sticks to the screen while the fan turns
    <div
      ref={run}
      data-testid="hero-cards-run"
      data-pinned={pinned}
      className="relative mb-16 w-full"
      style={pinned ? { height: `${100 + (n - 1) * STEP_VH}vh` } : undefined}
    >
      <div
        className={
          pinned
            ? "sticky top-0 grid h-svh content-center justify-items-center gap-6 pt-12"
            : "relative grid justify-items-center gap-6 pt-28"
        }
      >
        {/* A huge, very faint phrase behind the fan, like the old wheel's title (decorative).
            [DRAFT COPY] */}
        <p
          ref={ghost}
          data-testid="hero-cards-ghost"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[44%] -translate-y-1/2 text-center font-display text-[19vw] leading-[0.85] font-extrabold whitespace-nowrap text-white/[0.04] uppercase select-none [font-stretch:75%]"
        >
          What I do
        </p>
        <div
          role="tablist"
          // [DRAFT COPY]
          aria-label="What I do"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          onPointerUp={onPointerUp}
          onClickCapture={onClickCapture}
          className="relative h-[21.5rem] w-full touch-pan-y overflow-x-clip select-none sm:h-[28.5rem] lg:h-[32.5rem]"
        >
          {AREAS.map((a, k) => {
            const p = fanPose(k - active);
            return (
              <button
                key={a.title}
                ref={(el) => {
                  cards.current[k] = el;
                }}
                type="button"
                role="tab"
                id={`hero-card-${k}`}
                // Starts with the visible "No. 0x" (WCAG 2.5.3), then the area
                aria-label={`No. ${pad(k + 1)} · ${a.title}`}
                aria-selected={k === active}
                aria-controls="hero-card-panel"
                tabIndex={k === active ? 0 : -1}
                data-active={k === active}
                onClick={() => go(k)}
                onKeyDown={(e) => onKey(e, k)}
                className="wcard fan-card absolute top-2 left-1/2 flex h-[19.5rem] w-[15.5rem] lg:h-[30rem] lg:w-[24rem] flex-col gap-2 border border-white/15 bg-white/[0.05] p-2 text-left shadow-[0_30px_50px_-24px_rgb(0_0_0/0.9)] backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:h-[26.25rem] sm:w-[21rem]"
                // Pinned, the scroll sets these every frame; otherwise they follow the chosen card
                style={
                  pinned
                    ? undefined
                    : {
                        transform: `translateX(-50%) translate(${p.x}%, ${p.y}%) rotate(${p.rotate}deg) scale(${p.scale})`,
                        filter: p.blur > 0.05 ? `blur(${p.blur}px)` : "none",
                        zIndex: p.z,
                        opacity: p.shown ? 1 : 0,
                        pointerEvents: p.shown ? undefined : "none",
                      }
                }
              >
                <span className="min-h-0 flex-1 overflow-hidden bg-black/70">
                  <Constellation area={a} seed={k + 1} />
                </span>
                <span
                  aria-hidden="true"
                  className="flex items-center justify-between gap-2 px-1 pb-1 font-mono text-xs tracking-[0.12em] uppercase"
                >
                  {/* Only on the card in focus: faint text on blurred cards would fail contrast */}
                  <b className="font-medium whitespace-nowrap text-white opacity-0 transition-opacity [[data-active=true]_&]:opacity-100">
                    No. {pad(k + 1)}
                  </b>
                  <span className="size-2 shrink-0 bg-brand opacity-0 transition-opacity [[data-active=true]_&]:opacity-100" />
                </span>
              </button>
            );
          })}
        </div>

        {/* The card in the middle: a quiet line under it, so the cards lead */}
        <div
          ref={caption}
          role="tabpanel"
          id="hero-card-panel"
          aria-labelledby={`hero-card-${active}`}
          aria-live="polite"
          className="w-full max-w-xl"
        >
          <div
            key={active}
            className="wheel-panel-in grid justify-items-center gap-2.5 text-center"
          >
            <p data-testid="hero-card-name" className="font-mono text-xs tracking-[0.2em] text-foreground uppercase">
              {pad(active + 1)} · {area.title}
            </p>
            {/* [DRAFT COPY] */}
            <p className="max-w-[52ch] text-sm leading-relaxed text-muted-foreground">
              {area.proof}
            </p>
            <ul
              aria-label={`${area.title}: what it covers`}
              className="flex flex-wrap justify-center gap-x-3 gap-y-1 font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase"
            >
              {area.skills.map((s, i) => (
                <li key={s}>
                  {i > 0 && (
                    <span aria-hidden="true" className="mr-3">
                      ·
                    </span>
                  )}
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
