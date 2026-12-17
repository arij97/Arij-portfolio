"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { pullClock } from "@/components/intro/pull-clock";
import { LOGO_PATHS, LOGO_VIEWBOX } from "@/components/site-logo";
import { cn } from "@/lib/utils";
import { blends, heroScroll, orbit } from "./neural-math";
import type { NeuralScene } from "./neural-scene";

/** [DRAFT COPY] The three glass tags orbiting the network, from Arij's own line */
export const ORBIT_TAGS = ["Design", "Code", "AI"] as const;

/** [DRAFT COPY] The keyboard's layers, labelled as it splits apart on scroll */
export const LAYER_LABELS = [
  { layer: "caps", title: "Keycaps", note: "Blur · Focus · Design · Code" },
  { layer: "switches", title: "Switches", note: "Every key, lit in pink" },
  { layer: "plate", title: "Plate", note: "Holds it all in place" },
  { layer: "case", title: "Case", note: "Machined, made to last" },
] as const;

/** each label arrives a beat after the one above it */
const smoothK = (v: number, k: number) => {
  const x = Math.min(1, Math.max(0, (v - k * 0.12) / 0.5));
  return x * x * (3 - 2 * x);
};

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;

/**
 * The hero's neural network (three.js, neural-scene.ts), behind the hero's words. One fixed layer
 * the size of the screen, rendered at the page's root (a portal) so it can sit above the intro's
 * cover while the intro plays, then just under the page once it's done: the hero is see-through, and
 * the sections after it rise over the layer as you scroll.
 *  - Intro: as FOCUS counts up, a blurred cloud of pink and white particles gathers, sharpening,
 *    into a glowing sphere; then the sphere grows into a branching neural structure.
 *  - Hero: the network floats above a dark reflective floor (a mirrored copy fading away), turning
 *    slowly and breathing; three small glass tags orbit it (Design, Code, AI). The pointer pushes
 *    particles aside and makes the nearest cell body fire a pink pulse through the structure.
 *  - Scrolling out of the hero: the network folds into a turning cube of particles with Arij's mark
 *    on its front face (and unfolds scrolling back up).
 * Decorative (aria-hidden). "Pause motion" (in the hero) stops the turning, breathing, orbit and
 * pulses; the scroll still folds it. Only draws while the hero is on screen. Phones: fewer
 * particles, no reflection, dimmer behind the words. Reduced motion: one still frame of the network,
 * nothing else. No WebGL: nothing (the hero keeps its soft glow).
 */
export function NeuralLayer() {
  const [mounted, setMounted] = useState(false);
  const [motion, setMotion] = useState(false);
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<(HTMLSpanElement | null)[]>([]);
  const floor = useRef<HTMLDivElement>(null);
  const layerLabels = useRef<(HTMLSpanElement | null)[]>([]);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the portal needs document.body, after mount
    setMounted(true);
    setMotion(!prefersReducedMotion());
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!mounted) return;
    const cv = canvas.current;
    const box = layer.current;
    if (!cv || !box) return;
    const reduced = prefersReducedMotion();
    let scene: NeuralScene | null = null;
    let cancelled = false;
    let raf = 0;
    let pointer: { x: number; y: number } | null = null;
    let time = 0;
    let turn = 0;
    let t = 0; // monotonic intro time
    let last = performance.now();
    const born = performance.now();

    const hero = () => document.getElementById("hero");
    const progress = () => {
      const el = hero();
      return el ? heroScroll(window.scrollY - (el.offsetTop || 0), el.offsetHeight) : 0;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!scene) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = reduced ? 0 : progress();
      // hidden once the hero has scrolled away: nothing to draw
      box.style.visibility = p >= 1 ? "hidden" : "visible";
      if (p >= 1) return;
      const intro = pullClock.elapsed(now);
      t = Math.max(t, intro ?? (now - born) / 1000 + 1.4);
      const b = reduced ? { gather: 1, grow: 1, split: 0, shrink: 0, fold: 0 } : blends(t, 0, p);
      if (!pausedRef.current && !reduced) {
        time += dt;
        turn += dt * 0.08;
      }
      const small = window.innerWidth < 1024;
      // big and centred while the intro plays; it glides to its place as the network grows
      const center = reduced ? 0 : 1 - b.grow;
      const dim = (small ? 0.55 : 1) + (1 - (small ? 0.55 : 1)) * center;
      scene.render(
        { ...b, time, turn, pointer: pausedRef.current || reduced ? null : pointer, dim, center, drop: reduced ? 99 : t },
        dt,
      );
      // the keyboard's layer labels: one column left of the whole stack, each at its layer's height
      // (at least 40px apart, so they never overlap), a leader line reaching to its layer
      const labelShow = b.split * (1 - b.shrink);
      const spots = LAYER_LABELS.map((l) => (labelShow > 0.02 ? scene!.layerPoint(l.layer, b.split) : null));
      const column = Math.min(...spots.map((s) => s?.x ?? Infinity));
      let prevY = -Infinity;
      layerLabels.current.forEach((el, k) => {
        if (!el) return;
        const at = spots[k];
        if (!at || !Number.isFinite(column)) {
          el.style.opacity = "0";
          return;
        }
        const y = Math.max(at.y, prevY + 40);
        prevY = y;
        el.style.transform = `translate(${column.toFixed(1)}px, ${y.toFixed(1)}px) translate(-100%, -50%)`;
        el.style.opacity = smoothK(labelShow, k).toFixed(3);
      });
      // the glass tags follow their orbits; they fade as the cube forms
      const a = scene.anchor();
      tags.current.forEach((el, k) => {
        if (!el) return;
        const o = scene!.project(orbit(k, ORBIT_TAGS.length, reduced ? 0.6 : time, 1));
        const show = b.grow * (1 - b.fold) * (o.behind ? 0.35 : 1);
        el.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) translate(-50%, -50%) scale(${o.behind ? 0.85 : 1})`;
        el.style.opacity = show.toFixed(3);
        el.style.zIndex = o.behind ? "0" : "2";
      });
      if (floor.current) {
        floor.current.style.top = `${a.floor.toFixed(1)}px`;
        floor.current.style.left = `${(a.x - a.r * 1.8).toFixed(1)}px`;
        floor.current.style.width = `${(a.r * 3.6).toFixed(1)}px`;
        floor.current.style.opacity = (b.grow * (1 - b.fold) * 0.9).toFixed(3);
      }
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && scene) raf = requestAnimationFrame(frame);
    };

    const size = () => {
      scene?.resize(window.innerWidth, window.innerHeight);
      kick();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer = { x: e.clientX, y: e.clientY };
    };
    const onLeave = () => {
      pointer = null;
    };

    (async () => {
      const { createNeuralScene } = await import("./neural-scene");
      if (cancelled) return;
      const small = window.innerWidth < 768;
      const ink = getComputedStyle(box).color || "#ffffff";
      // the keyboard only where there's room beside the words; phones keep the network alone
      const font = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
      scene = createNeuralScene(cv, {
        count: small ? 1800 : 5200,
        mirror: !small,
        ink,
        logo: { paths: LOGO_PATHS, box: LOGO_VIEWBOX },
        keyboard: window.innerWidth >= 1024 ? font : null,
      });
      if (!scene) return; // no WebGL: the hero keeps its soft glow
      setLive(true);
      size();
      last = performance.now();
      if (reduced) {
        frame(performance.now());
        return;
      }
      kick();
      window.addEventListener("scroll", kick, { passive: true });
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    })();
    window.addEventListener("resize", size);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      scene?.dispose();
    };
  }, [mounted]);

  const pause = (
    <button
      type="button"
      aria-pressed={paused}
      onClick={() => setPaused((p) => !p)}
      hidden={!motion || !live}
      className={cn(
        "absolute bottom-6 left-4 z-10 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-4 font-mono text-xs tracking-[0.18em] text-white/80 uppercase transition-colors hover:border-white hover:text-white sm:left-10",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
      )}
    >
      <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );

  return (
    <>
      {pause}
      {mounted &&
        createPortal(
          <div
            ref={layer}
            data-testid="neural-layer"
            data-live={live}
            aria-hidden="true"
            className="neural-layer tone-dark pointer-events-none fixed inset-0 z-[19] overflow-hidden bg-black text-white"
          >
            {/* the dark reflective floor: a faint horizon line where the reflection starts */}
            <div ref={floor} className="neural-floor absolute h-px opacity-0" />
            <canvas ref={canvas} className="absolute inset-0 block size-full" />
            {LAYER_LABELS.map((l, k) => (
              <span
                key={l.layer}
                ref={(el) => {
                  layerLabels.current[k] = el;
                }}
                className="neural-label absolute top-0 left-0 grid justify-items-end gap-0.5 pr-14 text-right opacity-0"
              >
                <b className="text-sm font-semibold text-white">{l.title}</b>
                <span className="font-mono text-[11px] tracking-[0.12em] text-white/70 uppercase">{l.note}</span>
              </span>
            ))}
            {ORBIT_TAGS.map((t, k) => (
              <span
                key={t}
                ref={(el) => {
                  tags.current[k] = el;
                }}
                className="neural-glass absolute top-0 left-0 px-3 py-1.5 font-mono text-[11px] tracking-[0.2em] text-white uppercase opacity-0"
              >
                {t}
              </span>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
