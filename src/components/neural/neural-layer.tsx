"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { pullClock } from "@/components/intro/pull-clock";
import { LOGO_PATHS, LOGO_VIEWBOX } from "@/components/site-logo";
import { cn } from "@/lib/utils";
import { blends, heroScroll, orbit } from "./neural-math";
import type { NeuralScene } from "./neural-scene";
import { SLIDES, nextSlide } from "./screen-slides";
import { clackAndBlip } from "./sound";

/** [DRAFT COPY] The three glass tags orbiting the network, from Arij's own line */
export const ORBIT_TAGS = ["Design", "Code", "AI"] as const;

/** [DRAFT COPY] The computer's three keys, as real buttons laid over them */
export const SCREEN_KEYS = [
  { label: "Previous screen", dir: -1 },
  { label: "First screen", dir: 0 },
  { label: "Next screen", dir: 1 },
] as const;
/** s: a picture change (blur → focus) */
const CHANGE_S = 0.6;
/** s into the intro the hero's own arrival starts (the eyes come first) */
const INTRO_SHIFT = 2.4;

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
 *  - Wide screens: a retro computer sits inside the network (screen-model.ts), leaning toward the
 *    pointer; its screen shows Arij's work. Its keys (←, ●, →) have real buttons laid over them,
 *    and the arrow keys work while the hero has focus; each press changes the picture through a
 *    blur → focus pull, fires a pulse through the network and, if sound is on, clacks and blips.
 *    A caption names the picture for screen readers. Sound is off until turned on.
 *  - Scrolling out of the hero: the computer turns square to the camera and the camera flies into its
 *    screen, the picture breaking into big pixels as the next section rises (phones: the network
 *    folds into a turning cube of particles with Arij's mark instead).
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
  const layer = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const keyButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const [computer, setComputer] = useState(false);
  const [sound, setSound] = useState(false);
  const soundRef = useRef(false);
  /** the picture showing (state: for the caption), and the change in flight (refs: for the frame) */
  const [slide, setSlide] = useState(0);
  const slideRef = useRef({ now: 0, from: 0, at: -1e9 });
  const sceneRef = useRef<NeuralScene | null>(null);

  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  /** A key: dir −1 / +1 steps the screen, 0 goes back to the first picture */
  const press = (k: number) => {
    const s = slideRef.current;
    const dir = SCREEN_KEYS[k]!.dir;
    const next = dir === 0 ? 0 : nextSlide(s.now, dir);
    slideRef.current = { now: next, from: s.now, at: performance.now() };
    setSlide(next);
    sceneRef.current?.pressKey(k);
    if (soundRef.current) clackAndBlip();
  };
  const pressRef = useRef(press);
  useEffect(() => {
    pressRef.current = press;
  });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the portal needs document.body, after mount
    setMounted(true);
    setMotion(!prefersReducedMotion());
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    // the hero's morphing tiles pause with it (globals.css .morph-face)
    document.documentElement.toggleAttribute("data-motion-paused", paused);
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
    let hasComputer = false;
    /** when the intro started (it runs on the shared clock), or null when there was none */
    let introBorn: number | null = null;
    // the arrow keys change the screen while the hero (or a key over the model) has focus
    const onKey = (e: KeyboardEvent) => {
      if (!hasComputer || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      const inHero = (document.activeElement as Element | null)?.closest?.("#hero, [data-screen-keys]");
      if (!inHero) return;
      e.preventDefault();
      pressRef.current(e.key === "ArrowLeft" ? 0 : 2);
      kick();
    };
    window.addEventListener("keydown", onKey);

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
      // after an intro (the eyes), everything here starts as the focus square opens on the hero:
      // the sphere gathers, the computer drops in, the network grows round it
      const intro = pullClock.elapsed(now);
      if (intro !== null) introBorn = now - intro * 1000;
      t = Math.max(t, introBorn !== null ? (now - introBorn) / 1000 - INTRO_SHIFT : (now - born) / 1000 + 1.4);
      const b = reduced ? { gather: 1, grow: 1, square: 0, zoom: 0, pixel: 0, fold: 0 } : blends(t, 0, p);
      // with the computer, scrolling flies into its screen; without it, the network folds into the cube
      const withComputer = sceneRef.current !== null && hasComputer;
      if (withComputer) b.fold = 0;
      const sl = slideRef.current;
      const change = reduced ? 1 : Math.min(1, (now - sl.at) / 1000 / CHANGE_S);
      if (!pausedRef.current && !reduced) {
        time += dt;
        turn += dt * 0.08;
      }
      const small = window.innerWidth < 1024;
      // big and centred while the intro plays; it glides to its place as the network grows
      const center = reduced ? 0 : 1 - b.grow;
      // faint behind the centred headline, so the words read first
      const base = small ? 0.4 : 0.5;
      const dim = base + (1 - base) * center;
      scene.render(
        {
          ...b,
          time,
          turn,
          pointer: pausedRef.current || reduced ? null : pointer,
          dim,
          center,
          drop: reduced ? 99 : t,
          slide: sl.now,
          from: change >= 1 ? sl.now : sl.from,
          change: change >= 1 ? 0 : change,
        },
        dt,
      );
      // the real buttons sit over the model's keys, while the hero is up and the intro is done
      const ctl = controls.current;
      if (ctl) {
        const showKeys = withComputer && p < 0.04 && !document.documentElement.hasAttribute("data-pull-live");
        ctl.style.visibility = showKeys ? "visible" : "hidden";
        if (showKeys)
          keyButtons.current.forEach((btn, k) => {
            const at = scene!.keyPoint(k);
            if (!btn || !at) return;
            const s = Math.max(44, at.size);
            btn.style.transform = `translate(${(at.x - s / 2).toFixed(1)}px, ${(at.y - s / 2).toFixed(1)}px)`;
            btn.style.width = btn.style.height = `${s.toFixed(1)}px`;
          });
      }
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
      // the computer only where there's room beside the words; phones keep the network alone
      const family = (sel: string, fallback: string) => {
        const el = document.querySelector(sel);
        return (el && getComputedStyle(el).fontFamily) || fallback;
      };
      const fonts = {
        display: family("#hero h2", "Arial Narrow, sans-serif"),
        mono: family("#hero-hint", "ui-monospace, monospace"),
        sans: getComputedStyle(document.body).fontFamily || "system-ui, sans-serif",
      };
      // the retro computer is out of the hero for now (its code stays in screen-model.ts)
      hasComputer = false;
      scene = createNeuralScene(cv, {
        count: small ? 1800 : 5200,
        mirror: !small,
        ink,
        logo: { paths: LOGO_PATHS, box: LOGO_VIEWBOX },
        computer: hasComputer ? fonts : null,
      });
      if (!scene) return; // no WebGL: the hero keeps its soft glow
      sceneRef.current = scene;
      setLive(true);
      setComputer(hasComputer);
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
      window.removeEventListener("keydown", onKey);
      sceneRef.current = null;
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

  const soundToggle = (
    <button
      type="button"
      aria-pressed={sound}
      onClick={() => setSound((v) => !v)}
      hidden={!computer}
      className={cn(
        "absolute bottom-6 left-48 z-10 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-4 font-mono text-xs tracking-[0.18em] text-white/80 uppercase transition-colors hover:border-white hover:text-white sm:left-54",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
      )}
    >
      <span aria-hidden="true">{sound ? "🔊" : "🔈"}</span>
      {sound ? "Sound on" : "Sound off"}
    </button>
  );

  return (
    <>
      {pause}
      {soundToggle}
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
            {/* (the orbiting glass tags are off while the headline sits in the middle) */}
          </div>,
          document.body,
        )}
      {/* the computer's keys, as real buttons over the model (above the see-through hero) */}
      {mounted &&
        computer &&
        createPortal(
          <div ref={controls} data-screen-keys="" className="pointer-events-none fixed inset-0 z-[21]" style={{ visibility: "hidden" }}>
            {SCREEN_KEYS.map((k, i) => (
              <button
                key={k.label}
                ref={(el) => {
                  keyButtons.current[i] = el;
                }}
                type="button"
                aria-label={k.label}
                onClick={() => press(i)}
                className="screen-key pointer-events-auto absolute top-0 left-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff0045]"
              />
            ))}
            <p className="sr-only" aria-live="polite">
              Screen {slide + 1} of {SLIDES.length}: {SLIDES[slide]!.caption}
            </p>
          </div>,
          document.body,
        )}
    </>
  );
}
