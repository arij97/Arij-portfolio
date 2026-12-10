"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { SiteLogo } from "@/components/site-logo";
import { SiteNav } from "@/components/site-nav";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IntroFallback } from "./intro-fallback";
import { useIntroMode } from "./intro-state";
import {
  INTRO_DURATION,
  SHAPE_ORIGIN,
  handoffProgress,
  handoffTransform,
  logoVisible,
} from "./timeline";

// The WebGPU scene only runs in the browser.
const TriangleLed = dynamic(() => import("./triangle-led"), { ssr: false });

const TAGLINE = "Designing with clarity";
/** The tagline writes in over the 2.0–2.6s reveal window. */
const TAGLINE_START = 2.0;
const TAGLINE_STAGGER = 0.6 / TAGLINE.length;

/** CSS fade timings, matching the timeline (seconds). */
const fade = (delay: number, duration: number) =>
  ({
    "--intro-delay": `${delay}s`,
    "--intro-duration": `${duration}s`,
  }) as CSSProperties;

/**
 * Top of the home page. The name, title and hint fade in with CSS from first paint,
 * so they appear on time even if the 3D scene loads slowly. In "end" and "fallback"
 * modes (`intro-done`), everything shows at once.
 */
export function Intro() {
  const { mode, skip, fail } = useIntroMode();
  const [finished, setFinished] = useState(false);
  const playing = mode === "play" && !finished;
  const done = mode === "end" || mode === "fallback";
  const layer = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const [showLogo, setShowLogo] = useState(false);
  // The 3D scene unmounts once it's fully handed off, so the GPU rests while people read.
  const [sceneOn, setSceneOn] = useState(true);
  const section = useRef<HTMLElement>(null);

  // Skipping keeps keyboard focus in the intro instead of dropping it to the top.
  const skipAndFocus = useCallback(() => {
    skip();
    section.current?.focus({ preventScroll: true });
  }, [skip]);

  // Scroll handoff: shrink the scene layer toward the logo. Styles are written directly
  // (no re-render per scroll); only the logo's visibility goes through state.
  useEffect(() => {
    let frame = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const update = () => {
      frame = 0;
      const el = layer.current;
      if (!el) return;
      const h = handoffProgress(window.scrollY, window.innerHeight);
      // Aim at wherever the logo actually sits (its position changes with screen size)
      const logo = document.querySelector('a[aria-label="Arij Ben Hammadi, home"]')?.getBoundingClientRect();
      const target = logo ? { x: logo.left + logo.width / 2, y: logo.top + logo.height / 2 } : undefined;
      const t = handoffTransform(h, window.innerWidth, window.innerHeight, target);
      el.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) scale(${t.scale})`;
      el.style.opacity = String(t.opacity);
      // No blur for visitors who asked for reduced motion; the swap is a plain fade.
      el.style.filter = t.blur > 0 && !reducedMotion ? `blur(${t.blur}px)` : "none";
      el.style.visibility = t.opacity === 0 ? "hidden" : "visible";
      // Soft round mask that tightens as the layer shrinks, so the glow never shows
      // the layer's rectangular edge.
      // Sized to the nearest side; tightens within the first 15% of the handoff.
      const e = Math.min(1, h / 0.15);
      const mask =
        h > 0
          ? `radial-gradient(circle closest-side at ${SHAPE_ORIGIN.x * 100}% ${SHAPE_ORIGIN.y * 100}%, #000 ${300 - 240 * e - 30 * h}%, transparent ${400 - 305 * e - 25 * h}%)`
          : "none";
      el.style.maskImage = mask;
      el.style.webkitMaskImage = mask;
      // Name and hint clear out in the first half of the handoff, so the triangle
      // travels on a clean background.
      if (copy.current)
        copy.current.style.opacity = String(Math.max(0, 1 - h * 2));
      setShowLogo(logoVisible(h));
      // Header band takes the colour of the section under it, so content dissolves into it
      if (band.current) {
        const under = (document.elementsFromPoint?.(window.innerWidth / 2, 72) ?? [])
          .find((el) => el.tagName === "SECTION" && getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)");
        if (under) band.current.style.setProperty("--header-bg", getComputedStyle(under).backgroundColor);
      }
      setSceneOn(t.opacity > 0);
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
  }, []);

  // Hide the skip button once the sequence has run.
  useEffect(() => {
    if (mode !== "play") return;
    const id = window.setTimeout(
      () => setFinished(true),
      (INTRO_DURATION + 0.4) * 1000,
    );
    return () => window.clearTimeout(id);
  }, [mode]);

  // Esc skips while the intro plays.
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skipAndFocus();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, skipAndFocus]);

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label="Introduction"
      className={cn(
        "relative min-h-svh bg-black text-foreground outline-none",
        done && "intro-done",
      )}
      onClick={playing ? skipAndFocus : undefined}
    >
      {/* Fixed so the triangle stays on screen while it shrinks toward the logo */}
      <div
        ref={layer}
        className="fixed inset-0 bg-black will-change-transform"
        style={{
          transformOrigin: `${SHAPE_ORIGIN.x * 100}% ${SHAPE_ORIGIN.y * 100}%`,
        }}
      >
        {mode === "fallback" ? (
          <IntroFallback />
        ) : (
          sceneOn && <TriangleLed onError={fail} />
        )}
      </div>
      {/* Header: logo + nav. Clicks here never count as "skip intro". */}
      <div onClick={(e) => e.stopPropagation()}>
        {/* Subtle: a band in the colour of the section underneath, fading downward, so content
            dissolves under the header. No visible bar, border or shadow; the logo and links
            invert on their own (mix-blend-difference). */}
        <div
          ref={band}
          aria-hidden="true"
          className={cn(
            "pointer-events-none fixed inset-x-0 top-0 z-[29] h-24 transition-opacity duration-300 motion-reduce:transition-none",
            "bg-[linear-gradient(to_bottom,var(--header-bg,#000)_50%,transparent)]",
            showLogo ? "opacity-100" : "opacity-0",
          )}
        />
        <SiteLogo visible={showLogo} />
        <SiteNav visible={showLogo} />
      </div>

      <div ref={copy}>
        {/* Name stays in the page for screen readers and search, not on screen */}
        <h1 className="sr-only">Arij Ben Hammadi</h1>

        <div className="pointer-events-none absolute inset-x-4 top-[66svh] flex justify-center text-center">
          {/* [DRAFT COPY] Each letter sharpens out of blur, left to right. */}
          <p className="font-mono text-xs tracking-[0.3em] text-foreground/80 uppercase sm:text-sm">
            {/* Screen readers get the phrase in one piece; the letters are visual only */}
            <span className="sr-only">{TAGLINE}</span>
            <span aria-hidden>
              {[...TAGLINE].map((ch, i) => (
                <span
                  key={i}
                  className="intro-blur inline-block whitespace-pre"
                  style={fade(TAGLINE_START + i * TAGLINE_STAGGER, 0.7)}
                >
                  {ch}
                </span>
              ))}
            </span>
          </p>
        </div>

        <p
          className="intro-fade pointer-events-none absolute inset-x-0 bottom-8 text-center font-mono text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
          style={fade(INTRO_DURATION, 0.4)}
        >
          Scroll
        </p>
      </div>

      {playing && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-4 bottom-6 font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase"
          onClick={(e) => {
            e.stopPropagation();
            skipAndFocus();
          }}
        >
          Skip intro
        </Button>
      )}
    </section>
  );
}
