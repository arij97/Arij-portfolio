"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { SiteLogo } from "@/components/site-logo";
import { SiteNav } from "@/components/site-nav";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IntroFallback } from "./intro-fallback";
import { useIntroMode } from "./intro-state";
import {
  ENTER_DURATION,
  INTRO_DURATION,
  SHAPE_ORIGIN,
  enterProgress,
  handoffTransform,
  loaderPercent,
  logoVisible,
} from "./timeline";

// The WebGPU scene only runs in the browser.
const GlassFractal = dynamic(() => import("./glass-fractal"), { ssr: false });

const small = "font-mono text-xs tracking-[0.3em] uppercase";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * intro   — the scene plays and the loader fills
 * leaving — loader at 100% (or Skip / Esc): the glass shape shrinks into the logo and blurs out, quickly
 * gone    — the intro is removed for good; scrolling back up stops at the hero
 */
type Phase = "intro" | "leaving" | "gone";

/**
 * Top of the home page: a gate, not a scroll. The page can't scroll while it shows.
 * The tagline fades in with CSS from first paint, so it's on time even if the 3D scene loads slowly.
 */
export function Intro() {
  const { mode, skip, fail } = useIntroMode();
  const [phase, setPhase] = useState<Phase>("intro");
  const [percent, setPercent] = useState(0);
  // The loader runs on every load, with or without WebGPU. At 100% it lights up, then goes in.
  const [loaded, setLoaded] = useState(false);
  const [logoReached, setLogoReached] = useState(false);
  const showLogo = logoReached || phase === "gone";
  const layer = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);

  /** Shrink the scene layer toward the logo at handoff progress h (0..1). */
  const applyHandoff = useCallback((h: number) => {
    const el = layer.current;
    if (!el) return;
    // Aim at wherever the logo actually sits (its position changes with screen size)
    const logo = document
      .querySelector('a[aria-label="Arij Ben Hammadi, home"]')
      ?.getBoundingClientRect();
    const target = logo
      ? { x: logo.left + logo.width / 2, y: logo.top + logo.height / 2 }
      : undefined;
    const t = handoffTransform(
      h,
      window.innerWidth,
      window.innerHeight,
      target,
    );
    el.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) scale(${t.scale})`;
    el.style.opacity = String(t.opacity);
    el.style.filter = t.blur > 0 ? `blur(${t.blur}px)` : "none";
    // Soft round mask that tightens as the layer shrinks, so the glow never shows the
    // layer's rectangular edge. Sized to the nearest side; tightens within the first 15%.
    const e = Math.min(1, h / 0.15);
    const mask =
      h > 0
        ? `radial-gradient(circle closest-side at ${SHAPE_ORIGIN.x * 100}% ${SHAPE_ORIGIN.y * 100}%, #000 ${300 - 240 * e - 30 * h}%, transparent ${400 - 305 * e - 25 * h}%)`
        : "none";
    el.style.maskImage = mask;
    el.style.webkitMaskImage = mask;
    // Tagline and loader clear out in the first half, so the glass travels on a clean background.
    if (copy.current)
      copy.current.style.opacity = String(Math.max(0, 1 - h * 2));
    setLogoReached(logoVisible(h));
  }, []);

  /** The loader reaching 100%, Skip and Esc all lead here. */
  const go = useCallback(() => {
    if (phase !== "intro") return;
    skip(); // remembered for this visit
    if (prefersReducedMotion()) {
      setPhase("gone");
      return;
    }
    setPhase("leaving");
  }, [phase, skip]);

  // Loader: fills over the intro, then lights up.
  useEffect(() => {
    if (mode === null) return;
    const reduced = prefersReducedMotion();
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      setPercent(loaderPercent((performance.now() - start) / 1000));
      frame = requestAnimationFrame(tick);
    };
    if (!reduced) frame = requestAnimationFrame(tick);
    const done = window.setTimeout(
      () => setLoaded(true),
      reduced ? 0 : INTRO_DURATION * 1000,
    );
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(done);
    };
  }, [mode]);

  // Lit: hold the glow for a beat, then go straight in (no button to press).
  useEffect(() => {
    if (!loaded) return;
    const id = window.setTimeout(go, 0);
    return () => window.clearTimeout(id);
  }, [loaded, go]);

  // Handoff: animated with requestAnimationFrame, finished by a timer.
  useEffect(() => {
    if (phase !== "leaving") return;
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      applyHandoff(enterProgress((performance.now() - start) / 1000));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const done = window.setTimeout(
      () => setPhase("gone"),
      ENTER_DURATION * 1000,
    );
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(done);
    };
  }, [phase, applyHandoff]);

  // Gone: land at the top, hand focus to the hero.
  useEffect(() => {
    if (phase !== "gone") return;
    // Lets the hero play its own arrival (its accent shadow settles in)
    document.documentElement.dataset.landed = "";
    window.scrollTo?.(0, 0);
    document.getElementById("hero")?.focus({ preventScroll: true });
  }, [phase]);

  // No scrolling while the intro shows, and always start at the top: on reload the browser
  // would otherwise put back the old scroll position, part-way down behind the intro.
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
      if (under?.classList.contains("bg-brand"))
        document.documentElement.dataset.headerOn = "accent";
      else delete document.documentElement.dataset.headerOn;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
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
        <section
          aria-label="Introduction"
          className="relative min-h-svh bg-black text-foreground"
        >
          {/* Glass fractal scene (vgpu), light as the example designs it. Fixed so it stays on
              screen while it shrinks into the logo, revealing the black hero behind it. */}
          <div
            ref={layer}
            className="fixed inset-0 bg-[#fafafa] will-change-transform"
            style={{
              transformOrigin: `${SHAPE_ORIGIN.x * 100}% ${SHAPE_ORIGIN.y * 100}%`,
            }}
          >
            {mode === "fallback" ? (
              <IntroFallback />
            ) : (
              <GlassFractal onError={fail} />
            )}
          </div>

          <div ref={copy}>
            {/* Bottom-centre, under the glass shape and clear of it; Skip sits bottom-right
                (phones: Skip moves up above, so they never overlap) */}
            <div className="absolute inset-x-4 bottom-6 flex flex-col items-center gap-1 text-center">
              <div
                role="progressbar"
                aria-label="Loading"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={loaded ? 100 : percent}
                className={cn(
                  small,
                  "flex min-h-11 items-center gap-3",
                  "text-neutral-600",
                )}
              >
                <span aria-hidden>Loading</span>
                <span
                  aria-hidden
                  className="relative h-px w-24 bg-black/15 sm:w-32"
                >
                  <span
                    className="absolute inset-y-0 left-0 bg-neutral-900"
                    style={{ width: `${loaded ? 100 : percent}%` }}
                  />
                </span>
                <span aria-hidden className="w-[4ch] text-right tabular-nums">
                  {loaded ? 100 : percent}%
                </span>
              </div>
            </div>
          </div>

          {phase === "intro" && !loaded && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                small,
                "absolute right-4 bottom-28 tracking-[0.2em] text-neutral-600 sm:bottom-6 hover:bg-black/5 hover:text-neutral-950",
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
