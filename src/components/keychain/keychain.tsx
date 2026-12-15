"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { TAGS } from "./keychain-data";
import type { KeychainScene, Pose } from "./keychain-scene";
import { dragAngle, dropOffset, isSettled, pointerKick, stepFlip, stepSwing, type Swing } from "./swing";

/** s: how long the drop-in plays before the keychain can rest */
const DROP_FOR = 2.4;
/** px: a mouse passing this close to a tag nudges it */
const REACH = 190;

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * The hero keychain (three.js): a metal clip and ring with five tags, Arij's words on their fronts
 * and short facts on their backs (keychain-data.ts). After the intro it drops in and swings to a
 * stop. A passing mouse nudges the tags; a tag can be grabbed and swung; clicking a tag (or Enter /
 * Space on it) turns it over. At rest it stays still: nothing moves on its own.
 * Each tag has a real button laid over it (they follow the tags on screen), named with the tag's
 * words, so the keyboard and screen readers can turn them over too.
 * three.js loads only when the hero is on screen; nothing is drawn while it's off screen.
 * Reduced motion: no drop, swing or drag; tags turn over at once. No WebGL: no keychain.
 */
export function Keychain({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [ready, setReady] = useState(false);
  const [flipped, setFlipped] = useState<boolean[]>(() => TAGS.map(() => false));
  /** Everything the frame loop keeps between frames (never React state: it changes every frame) */
  const sim = useRef({
    scene: null as KeychainScene | null,
    ring: { a: 0, v: 0 } as Swing,
    tags: TAGS.map(() => ({ a: 0, v: 0 }) as Swing),
    flip: TAGS.map(() => 0),
    target: TAGS.map(() => 0 as 0 | 1),
    start: null as number | null,
    drag: null as null | { i: number; moved: boolean; x: number; y: number; t: number },
    blockClick: false,
    pointer: null as null | { x: number; t: number },
    reduced: false,
    kick: () => {},
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv || typeof IntersectionObserver === "undefined") return;
    const s = sim.current;
    s.reduced = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    let visible = false;
    let loading = false;
    let cancelled = false;

    const pose = (y: number): Pose => ({
      y,
      ring: s.ring.a,
      tags: s.tags.map((t, i) => ({ a: t.a, flip: s.flip[i]!, lean: t.a * 0.25 })),
    });
    const draw = (y: number) => {
      const scene = s.scene;
      if (!scene) return;
      scene.render(pose(y));
      // the buttons follow their tags
      buttons.current.forEach((b, i) => {
        if (!b) return;
        const r = scene.tagRect(i);
        Object.assign(b.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
      });
    };

    const tick = (now: number) => {
      raf = 0;
      if (cancelled || !visible || !s.scene) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // wait for the intro to hand over (it marks the page as landed), then drop in
      if (s.start === null) {
        if (s.reduced || document.documentElement.hasAttribute("data-landed")) {
          s.start = now;
          if (!s.reduced) {
            s.ring.v = 0.9;
            s.tags.forEach((t, i) => (t.v = (i % 2 ? -1 : 1) * (0.6 + 0.15 * i)));
          }
        } else {
          draw(dropOffset(0));
          raf = requestAnimationFrame(tick);
          return;
        }
      }
      const since = (now - s.start) / 1000;
      const y = s.reduced ? 0 : dropOffset(since);
      if (!s.reduced) {
        const before = s.ring.v;
        s.ring = stepSwing(s.ring, dt, 170, 2.0);
        const ringPull = dt > 0 ? -((s.ring.v - before) / dt) * 0.9 : 0;
        s.tags = s.tags.map((t, i) => {
          if (s.drag?.i === i && s.drag.moved) return t; // the pointer holds it
          return stepSwing(t, dt, TAGS[i]!.drop + TAGS[i]!.h / 2, 1.7, ringPull);
        });
      }
      s.flip = s.flip.map((p, i) => (s.reduced ? s.target[i]! : stepFlip(p, s.target[i]!, dt)));
      draw(y);
      const moving =
        (!s.reduced && since < DROP_FOR) ||
        !!s.drag ||
        !isSettled(s.ring) ||
        s.tags.some((t) => !isSettled(t)) ||
        s.flip.some((p, i) => p !== s.target[i]);
      if (moving) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (raf || !visible || !s.scene || cancelled) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    s.kick = kick;

    const load = async () => {
      if (s.scene || loading) return;
      loading = true;
      const { createKeychainScene } = await import("./keychain-scene");
      // the tags print with the page's fonts: wait for them
      await document.fonts?.ready;
      if (cancelled) return;
      const scene = createKeychainScene(cv, TAGS);
      if (!scene) return; // no WebGL: no keychain
      s.scene = scene;
      const r = el.getBoundingClientRect();
      scene.resize(r.width, r.height);
      setReady(true);
      kick();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = !!entry?.isIntersecting;
        if (visible) {
          void load();
          kick();
        }
      },
      { rootMargin: "20% 0px" },
    );
    io.observe(el);
    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            const r = el.getBoundingClientRect();
            s.scene?.resize(r.width, r.height);
            if (s.scene) draw(s.start === null ? dropOffset(0) : 0);
            kick();
          });
    resize?.observe(el);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      resize?.disconnect();
      s.scene?.dispose();
      s.scene = null;
      s.kick = () => {};
    };
  }, []);

  // A tag's turn: the loop eases it over
  useEffect(() => {
    const s = sim.current;
    s.target = flipped.map((f) => (f ? 1 : 0));
    s.kick();
  }, [flipped]);

  /** Canvas-relative pointer position */
  const local = (e: PointerEvent<HTMLElement>) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (!s.scene || s.reduced || e.button !== 0) return;
    const p = local(e);
    const i = s.scene.pick(p.x, p.y);
    if (i !== null) s.drag = { i, moved: false, x: p.x, y: p.y, t: performance.now() };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (!s.scene || s.reduced) return;
    const p = local(e);
    const now = performance.now();
    const drag = s.drag;
    if (drag) {
      if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) > 6) {
        drag.moved = true;
        // only now take the pointer, so a plain click still reaches the tag's button
        try {
          box.current?.setPointerCapture(e.pointerId);
        } catch {
          // no capture (tests)
        }
      }
      if (drag.moved) {
        const piv = s.scene.pivot(drag.i);
        const t = s.tags[drag.i]!;
        const a = dragAngle(piv.x, piv.y, p.x, p.y) - s.ring.a;
        const dt = Math.max(0.008, (now - drag.t) / 1000);
        s.tags[drag.i] = { a, v: (a - t.a) / dt };
        drag.t = now;
        s.kick();
      }
      return;
    }
    if (e.pointerType !== "mouse") return;
    // a passing mouse nudges the tags near it
    const prev = s.pointer;
    s.pointer = { x: p.x, t: now };
    if (!prev) return;
    const vx = (p.x - prev.x) / Math.max(0.008, (now - prev.t) / 1000);
    let nudged = false;
    s.tags.forEach((t, i) => {
      const r = s.scene!.tagRect(i);
      const d = Math.hypot(p.x - (r.x + r.w / 2), p.y - (r.y + r.h / 2));
      const k = pointerKick(vx, d, REACH);
      if (k !== 0) {
        t.v += k * 0.12;
        nudged = true;
      }
    });
    if (nudged) {
      s.ring.v += (vx / 1400) * 0.02;
      s.kick();
    }
  };
  const onPointerUp = () => {
    const s = sim.current;
    if (s.drag?.moved) s.blockClick = true; // a swing, not a click
    s.drag = null;
    s.kick();
  };

  const turn = (i: number) => {
    const s = sim.current;
    if (s.blockClick) {
      s.blockClick = false;
      return;
    }
    setFlipped((f) => f.map((v, k) => (k === i ? !v : v)));
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label="Keychain"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => (sim.current.pointer = null)}
      className={cn("relative touch-pan-y select-none", className)}
    >
      <canvas
        ref={canvas}
        data-testid="keychain-canvas"
        aria-hidden="true"
        className={cn(
          "absolute inset-0 h-full w-full transition-opacity duration-500 motion-reduce:transition-none",
          ready ? "opacity-100" : "opacity-0",
        )}
      />
      {/* A real button over each tag: it turns the tag over (laid out by the frame loop) */}
      {ready &&
        TAGS.map((tag, i) => (
          <button
            key={tag.front}
            ref={(b) => {
              buttons.current[i] = b;
            }}
            type="button"
            aria-pressed={flipped[i]}
            aria-label={`${tag.front}: turn over`}
            onClick={() => turn(i)}
            className="absolute cursor-grab rounded-xl bg-transparent active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          />
        ))}
    </div>
  );
}
