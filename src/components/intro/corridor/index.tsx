"use client";

// Intro scene: a small figure walks down a dark, foggy corridor toward a glowing red doorway
// (the site's focus square) while the loader fills. The scene comes from a soft blur into focus.
// Original scene; the corridor is a WebGPU shader (corridor.wgsl), the figure an SVG on top.

import { useEffect, useRef, useState } from "react";
import { doorSize, walkFrame } from "../timeline";
import type { CorridorGpu } from "./corridor-gpu";
import { Figure } from "./figure";

/** The figure's height at the start of the walk, as a multiple of the doorway's half-height. */
const START_HEIGHT = 2.6;
/** How far in front of the doorway it starts, in viewport heights. */
const START_DISTANCE = 0.3;

export function Corridor({
  progress,
  onError,
}: {
  /** Loader progress, 0..1 */
  progress: number;
  onError?: (error: unknown) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const gpu = useRef<CorridorGpu | null>(null);
  const progressRef = useRef(progress);
  const onErrorRef = useRef(onError);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    progressRef.current = progress;
    gpu.current?.focus(walkFrame(progress).focus);
  }, [progress]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // Start the shader. One GPU instance per canvas at a time: a remount (React's dev double
  // effect) waits for the previous start to finish, so disposing it can't unconfigure ours.
  const previous = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let cancelled = false;
    const run = previous.current
      .then(() => (cancelled ? null : import("./corridor-gpu").then(({ createCorridor }) => createCorridor(el))))
      .then((c) => {
        if (!c) return;
        if (cancelled) return c.dispose();
        gpu.current = c;
        c.focus(walkFrame(progressRef.current).focus);
        setReady(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) onErrorRef.current?.(error);
      });
    previous.current = run;
    return () => {
      cancelled = true;
      gpu.current?.dispose();
      gpu.current = null;
    };
  }, []);

  // Figure: walks toward the doorway with the loader, and shifts with the view
  useEffect(() => {
    const target = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target.x = e.clientX / window.innerWidth - 0.5;
      target.y = e.clientY / window.innerHeight - 0.5;
      gpu.current?.pointer(target.x, target.y);
    };
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = figure.current;
      if (!el) return;
      eased.x += (target.x - eased.x) * 0.06;
      eased.y += (target.y - eased.y) * 0.06;
      const vh = window.innerHeight;
      const door = doorSize(window.innerWidth, vh);
      const walk = walkFrame(progressRef.current);
      const height = door.y * START_HEIGHT * walk.scale * vh;
      // Feet: from in front of the doorway to its threshold
      const feet = (0.5 + door.y + START_DISTANCE * (1 - walk.depth)) * vh;
      const x = window.innerWidth / 2 + eased.x * 0.025 * vh;
      const y = feet + eased.y * 0.025 * vh;
      el.style.height = `${height}px`;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
      // Always soft and faded, like a shape seen through the haze (a touch softer at the start)
      el.style.filter = `blur(${Math.max(1.5, height * 0.035) + (1 - walk.focus) * 2}px)`;
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#120010]">
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`block h-full w-full touch-pan-y transition-opacity duration-700 motion-reduce:transition-none ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />
      <div ref={figure} className="pointer-events-none absolute top-0 left-0 aspect-[2/5] text-[#0b0007] opacity-60">
        <Figure walking={progress < 1} className="h-full w-full" />
      </div>
    </div>
  );
}

export default Corridor;
