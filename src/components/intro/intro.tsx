"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SiteNav } from "@/components/site-nav";
import { cn } from "@/lib/utils";
import { cardSize, gridLayout, AUTO_FLIP_S, isLabelled, labelAt, REVEAL_S, revealFrame } from "./intro-grid";
import { IntroScene, type IntroControl } from "./intro-scene";
import { pullClock } from "./pull-clock";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * gate   — the grid and the card wait for a flip
 * reveal — the card turns over, fills the screen and the cover fades off the page
 * gone   — the intro is removed for good
 */
type Phase = "gate" | "reveal" | "gone";

/** The page behind the intro: kept out of reach of keys and screen readers while the card waits. */
const BEHIND = 'main > :not([data-testid="intro"]):not(.nav-shell), body > footer';

const small = "font-mono text-[11px] tracking-[0.14em] uppercase";

/**
 * Top of the home page. The first screen is a grid of square cells, white and pale grey, the white
 * ones labelled with what I do and where (a pink square beside each), and one black card in the
 * middle. The cells react to the pointer (a pink tint and a swelling square, rippling outwards: three.js,
 * intro-scene.tsx). Flip the card (click, tap, Enter or Space) and it turns over, grows to fill the
 * screen and the cover fades away; then the hero's agents start building it (hero-agents.tsx) and
 * the logo and nav appear.
 *
 * A gate, so it's kept kind: a "Skip intro" button, Esc or a scroll jumps straight to the page, and
 * the card flips itself after about three seconds (WCAG 2.2.2), so nobody has to find the card. The page behind is inert until it's
 * gone. Reduced motion, or arriving on a #link: no intro at all.
 */
export function Intro() {
  const [phase, setPhase] = useState<Phase>("gate");
  const [logoReached, setLogoReached] = useState(false);
  const [layout, setLayout] = useState<{ w: number; h: number } | null>(null);
  const [gl, setGl] = useState(true);
  const showLogo = logoReached || phase === "gone";
  const cover = useRef<HTMLDivElement>(null);
  const control = useRef<IntroControl>({ revealAt: null });

  const flip = useCallback(() => setPhase((p) => (p === "gate" ? "reveal" : p)), []);
  const skip = useCallback(() => setPhase("gone"), []);
  const unavailable = useCallback(() => setGl(false), []);

  // Skipped at once for reduced motion or a #link; otherwise measure the screen for the grid
  useEffect(() => {
    if (prefersReducedMotion() || window.location.hash) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
      setPhase("gone");
      return;
    }
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setLayout({ w: window.innerWidth, h: window.innerHeight }));
    };
    setLayout({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
    };
  }, []);

  // The page behind waits, out of reach, until the intro is gone
  useEffect(() => {
    if (phase === "gone") return;
    const held = Array.from(document.querySelectorAll<HTMLElement>(BEHIND));
    held.forEach((el) => el.setAttribute("inert", ""));
    return () => held.forEach((el) => el.removeAttribute("inert"));
  }, [phase]);

  // The gate: the card turns itself over after a few seconds (a click or tap, Enter or Space does it sooner);
  // Esc or a scroll skips the intro. The timer doesn't wait on the pointer: the flip is automatic.
  useEffect(() => {
    if (phase !== "gate") return;
    const auto = window.setTimeout(flip, AUTO_FLIP_S * 1000);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    const onWheel = () => skip();
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.clearTimeout(auto);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [phase, flip, skip]);

  // The reveal: the card turns and grows (intro-scene.tsx reads the same clock); here the cover fades
  useEffect(() => {
    if (phase !== "reveal") return;
    const root = document.documentElement;
    const start = performance.now();
    control.current.revealAt = start;
    // the hero's cards come into their fan as the cover fades, so start their clock a little ahead
    pullClock.start(start - 600);
    root.dataset.pullLive = "";
    let frame = 0;
    let logo = false;
    const tick = (now: number) => {
      const f = revealFrame(Math.max(0, (now - start) / 1000));
      if (cover.current) cover.current.style.opacity = String(f.cover);
      if (f.landed) root.dataset.landed = "";
      if (f.logo && !logo) {
        logo = true;
        setLogoReached(true);
      }
      if (f.done) return skip();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // Nothing can stay stuck: it ends on time even if frames stall
    const timeout = window.setTimeout(skip, (REVEAL_S + 0.4) * 1000);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", skip, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", skip);
      pullClock.stop();
      delete root.dataset.pullLive;
    };
  }, [phase, skip]);

  // Gone: the hero's own arrival plays (or has played), the header shows.
  useEffect(() => {
    if (phase !== "gone") return;
    document.documentElement.dataset.landed = "";
  }, [phase]);

  const grid = layout ? gridLayout(layout.w, layout.h) : null;
  const card = layout ? cardSize(layout.w, layout.h) : null;

  return (
    <>
      {/* Skip link, first in tab order once the intro is gone (WCAG 2.4.1) */}
      {phase === "gone" && (
        <a
          href="#hero"
          className="fixed top-3 left-3 z-50 -translate-y-24 bg-white px-4 py-3 font-mono text-xs font-medium tracking-[0.18em] text-black uppercase transition-transform focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Skip to content
        </a>
      )}
      <SiteNav visible={showLogo} />

      {phase !== "gone" && (
        <div
          data-intro-pull=""
          data-testid="intro"
          role="dialog"
          aria-modal="true"
          aria-label="Welcome"
          className={cn("fixed inset-0 z-40 overflow-hidden text-black", phase === "reveal" && "pointer-events-none")}
        >
          {/* The cover: the grid and the card; it fades away to show the hero */}
          <div ref={cover} data-testid="intro-scene" className="intro-cover absolute inset-0 bg-white">
            {grid && layout && card && (
              <>
                {/* The cells (decorative): the cells' pink squares swell with the hover (--h, set from intro-scene.tsx) */}
                <div
                  aria-hidden="true"
                  data-testid="intro-grid"
                  className="absolute inset-0 grid content-start"
                  style={{ gridTemplateColumns: `repeat(${grid.cols}, ${grid.cell}px)`, gridAutoRows: `${grid.cell}px` }}
                >
                  {Array.from({ length: grid.cols * grid.rows }, (_, i) => {
                    const col = i % grid.cols;
                    const row = Math.floor(i / grid.cols);
                    const white = isLabelled(col);
                    return (
                      <div
                        key={i}
                        data-intro-cell=""
                        className={cn(
                          "box-border flex items-center justify-center gap-2 border-r-2 border-b-2 border-[#e2e2e2] px-3",
                          white ? "bg-white" : "bg-[#f8f8f8]",
                        )}
                      >
                        {white && (
                          <>
                            <span className="size-1.5 shrink-0 bg-[#ff0045] [transform:scale(calc(1+var(--h,0)*1.8))]" />
                            <span className={cn(small, "text-center text-[#2a2a2a]")}>{labelAt(col, row, grid.cols)}</span>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* three.js: the hover ripple and the card */}
                {gl && <IntroScene w={layout.w} h={layout.h} cols={grid.cols} rows={grid.rows} cell={grid.cell} control={control} onUnavailable={unavailable} />}

                {/* The real control: the card's own size and place. Without WebGL it is the card. */}
                <button
                  type="button"
                  onClick={flip}
                  data-testid="intro-card"
                  aria-label="Flip the card to enter the portfolio"
                  style={{ width: card.cw, height: card.ch }}
                  className={cn(
                    "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-6 focus-visible:outline-[#ff0045]",
                    gl ? "bg-transparent" : "flex flex-col justify-between bg-[#0a0a0a] p-5 text-left text-white",
                  )}
                >
                  {!gl && (
                    <>
                      <span className="size-3 bg-[#ff0045]" />
                      {/* two square eyes (decorative) */}
                      <svg aria-hidden="true" viewBox="0 0 100 40" className="w-full">
                        {[10, 56].map((x) => (
                          <g key={x}>
                            <rect x={x} y="2" width="34" height="30" fill="#fff" />
                            <rect x={x + 10} y="10" width="14" height="14" fill="#0a0a0a" />
                            <rect x={x + 18} y="11.5" width="4" height="4" fill="#ff0045" />
                          </g>
                        ))}
                      </svg>
                      <span className={cn(small, "text-white/80")}>Design engineer</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={skip}
                  className={cn(
                    small,
                    "absolute bottom-4 left-4 min-h-11 bg-white px-4 text-black outline-2 outline-black hover:bg-black hover:text-white focus-visible:outline-offset-2 focus-visible:outline-[#ff0045]",
                  )}
                >
                  Skip intro
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
