"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SiteLogo } from "@/components/site-logo";
import { SiteNav } from "@/components/site-nav";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CENTER,
  ENTER_DURATION,
  INTRO_DURATION,
  PATH,
  REDUCED_HOLD,
  brushWidth,
  fitComp,
  formatPercent,
  heroLands,
  lineBlur,
  loaderPercent,
  logoVisible,
  outroFrame,
  wipeShown,
} from "./wipe";

const small = "font-mono text-xs tracking-[0.3em] uppercase";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * intro   — the page sits behind misted glass; a clear trail wipes a spiral, the counter runs
 * leaving — 100% (or Skip / Esc): the clear patch grows over the whole screen
 * gone    — the intro is removed for good; scrolling back up stops at the hero
 */
type Phase = "intro" | "leaving" | "gone";

/**
 * Top of the home page: "Your vision is blurry?" The real hero sits behind misted glass (a blurred,
 * tinted, grainy layer over it). A clear trail, led by the pink focus square from the hero, wipes a
 * spiral through the mist while the counter runs to 100%; then the clear patch grows over the whole
 * screen and you're in, sharp. The mist is cut with an SVG mask (the trail is a stroked path,
 * dashed to show only what's wiped). It's a gate, not a scroll: the page can't scroll meanwhile.
 * Reduced motion: no wipe; the line shows for a moment, then the mist simply goes.
 */
export function Intro() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [percent, setPercent] = useState(0);
  const [logoReached, setLogoReached] = useState(false);
  const showLogo = logoReached || phase === "gone";
  const fog = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGGElement>(null);
  const stroke = useRef<SVGPathElement>(null);
  const square = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const shown = useRef(0);

  /** Draws the wiped trail (shown 0..1) and the clear patch's growth (expand ≥ 1). */
  const draw = useCallback((wiped: number, expand: number) => {
    const g = trail.current;
    const path = stroke.current;
    if (!g || !path) return;
    const f = fitComp(window.innerWidth, window.innerHeight);
    const length = typeof path.getTotalLength === "function" ? path.getTotalLength() : 2600;
    const drawn = wiped * length;
    g.setAttribute(
      "transform",
      `translate(${f.ox} ${f.oy}) scale(${f.s}) translate(${CENTER.x} ${CENTER.y}) scale(${expand}) translate(${-CENTER.x} ${-CENTER.y})`,
    );
    path.style.strokeWidth = drawn > 0.5 ? String(brushWidth(wiped)) : "0";
    path.style.strokeDasharray = `${drawn} ${length + 1}`;
    // The focus square rides the head of the trail
    const sq = square.current;
    if (sq && typeof path.getPointAtLength === "function") {
      const p = path.getPointAtLength(drawn);
      sq.style.transform = `translate(${f.ox + p.x * f.s}px, ${f.oy + p.y * f.s}px) translate(-50%, -50%)`;
      if (wiped > 0) sq.style.opacity = "1";
    }
  }, []);

  /** 100%, Skip and Esc all lead here. */
  const go = useCallback(() => {
    if (phase !== "intro") return;
    setPhase(prefersReducedMotion() ? "gone" : "leaving");
  }, [phase]);

  // The wipe, and the counter with it; at 100% it goes straight in.
  useEffect(() => {
    if (phase !== "intro") return;
    const reduced = prefersReducedMotion();
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      shown.current = wipeShown(t);
      draw(shown.current, 1);
      line.current?.style.setProperty("--line-blur", `${lineBlur(shown.current)}px`);
      setPercent(loaderPercent(t));
      frame = requestAnimationFrame(tick);
    };
    if (!reduced) frame = requestAnimationFrame(tick);
    const done = window.setTimeout(() => {
      setPercent(100);
      go();
    }, (reduced ? REDUCED_HOLD : INTRO_DURATION) * 1000);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(done);
    };
  }, [phase, go, draw]);

  // Handoff: the square and copy go, the clear patch grows over the screen.
  useEffect(() => {
    if (phase !== "leaving") return;
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const elapsed = (performance.now() - start) / 1000;
      const o = outroFrame(elapsed);
      // Skipped part-way: the trail finishes as the patch grows
      draw(Math.max(shown.current, Math.min(1, elapsed / (ENTER_DURATION * 0.3))), o.expand);
      if (square.current) square.current.style.opacity = String(o.square);
      if (copy.current) copy.current.style.opacity = String(o.copy);
      if (fog.current) fog.current.style.opacity = String(o.mist);
      if (heroLands(elapsed)) document.documentElement.dataset.landed = "";
      setLogoReached(logoVisible(elapsed));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const done = window.setTimeout(() => setPhase("gone"), ENTER_DURATION * 1000);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(done);
    };
  }, [phase, draw]);

  // Gone: land at the top, hand focus to the hero.
  useEffect(() => {
    if (phase !== "gone") return;
    // Lets the hero play its own arrival (its accent shadow settles in)
    document.documentElement.dataset.landed = "";
    window.scrollTo?.(0, 0);
    document.getElementById("hero")?.focus({ preventScroll: true });
  }, [phase]);

  // No scrolling while the intro shows, and always start at the top: on reload the browser
  // would otherwise put back the old scroll position.
  useEffect(() => {
    if (phase === "gone") return;
    const root = document.documentElement;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo?.(0, 0);
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
    };
  }, [phase]);

  // Esc skips straight in while the intro shows.
  useEffect(() => {
    if (phase !== "intro") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && go();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, go]);

  // Header band takes the colour of the section under it, so content dissolves into it.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const under = (
        document.elementsFromPoint?.(window.innerWidth / 2, 72) ?? []
      ).find(
        (el) =>
          el.tagName === "SECTION" &&
          getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)",
      );
      if (under)
        band.current?.style.setProperty(
          "--header-bg",
          getComputedStyle(under).backgroundColor,
        );
      // Over the accent section, inverting colours would turn the header cyan (low contrast):
      // switch the logo and nav to plain black there (globals.css [data-header-on]).
      if (under?.hasAttribute("data-accent"))
        document.documentElement.dataset.headerOn = "accent";
      else delete document.documentElement.dataset.headerOn;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Switching theme changes the section colours under the header too
    const themeWatch =
      typeof MutationObserver === "undefined" ? null : new MutationObserver(schedule);
    themeWatch?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      themeWatch?.disconnect();
    };
  }, [phase]);

  return (
    <>
      {/* Header: logo + nav. Subtle: a band in the colour of the section underneath, fading
          downward, so content dissolves under it. The logo and links invert on their own. */}
      <div
        ref={band}
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-[29] h-24 transition-opacity duration-300 motion-reduce:transition-none",
          "bg-[linear-gradient(to_bottom,var(--header-bg,#000)_50%,transparent)]",
          showLogo ? "opacity-100" : "opacity-0",
        )}
      />
      {/* Skip link, first in tab order once the intro is gone (WCAG 2.4.1) */}
      {phase === "gone" && (
        <a
          href="#hero"
          className="fixed top-3 left-3 z-50 -translate-y-24 bg-white px-4 py-3 font-mono text-xs font-medium tracking-[0.18em] text-black uppercase transition-transform focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Skip to content
        </a>
      )}
      <SiteLogo visible={showLogo} />
      <SiteNav visible={showLogo} />

      {phase !== "gone" && (
        <section aria-label="Introduction" className="fixed inset-0 z-40 overflow-hidden text-foreground">
          {/* The mask that cuts the wiped trail out of the mist (white = mist, black = clear) */}
          <svg aria-hidden="true" width="0" height="0" className="absolute">
            <defs>
              <filter id="intro-soft" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="10" />
              </filter>
              <mask id="intro-wipe" maskUnits="userSpaceOnUse" x="-20000" y="-20000" width="40000" height="40000">
                <rect x="-20000" y="-20000" width="40000" height="40000" fill="white" />
                <g ref={trail}>
                  <path
                    ref={stroke}
                    d={PATH}
                    fill="none"
                    stroke="black"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={0}
                    filter="url(#intro-soft)"
                  />
                </g>
              </mask>
            </defs>
          </svg>

          {/* Misted glass over the real hero (decorative) */}
          <div ref={fog} data-testid="intro-scene" aria-hidden="true" className="intro-fog absolute inset-0" />

          {/* The pink focus square leads the trail (decorative) */}
          <div
            ref={square}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 size-6 border-2 border-brand opacity-0"
          />

          <div ref={copy}>
            {/* [DRAFT COPY] */}
            {/* Two lines, in the middle; blurry at first, sharpening as the wipe passes */}
            <p
              ref={line}
              className="intro-line absolute inset-x-4 top-1/2 -translate-y-1/2 text-center font-display text-6xl leading-[0.88] font-extrabold uppercase [font-stretch:75%] sm:text-8xl"
              style={{ filter: "blur(var(--line-blur, 8px))" }}
            >
              <span className="block">Your vision</span> <span className="block">is blurry?</span>
            </p>
            <div className="absolute inset-x-4 bottom-8 flex justify-center">
              <div
                role="progressbar"
                aria-label="Loading"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="intro-line flex min-h-11 items-center font-mono text-lg tracking-[-0.03em] tabular-nums sm:text-2xl"
              >
                <span aria-hidden>[</span>
                <span aria-hidden className="inline-block w-[3.35em] text-center">
                  {formatPercent(percent)}
                </span>
                <span aria-hidden>]</span>
              </div>
            </div>
          </div>

          {phase === "intro" && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                small,
                "intro-line absolute right-4 bottom-24 tracking-[0.2em] text-foreground hover:bg-foreground/10 sm:bottom-8",
              )}
              onClick={go}
            >
              Skip intro
            </Button>
          )}
        </section>
      )}
    </>
  );
}
