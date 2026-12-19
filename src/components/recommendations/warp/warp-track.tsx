"use client";

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent,
  type Ref,
} from "react";
import { cn } from "@/lib/utils";
import type { Recommendation } from "../recommendations-data";
import { createEngine, type Engine } from "./engine";
import { BUFFER, SHOWN_H, STAGE } from "./geometry";
import { LOOP, middleCard, settledAt } from "./timeline";

/** s: how long the track takes to glide to a card you chose */
const GLIDE_S = 0.7;

export type WarpTrackHandle = {
  /** Glide the track to card k (it settles in the middle, whole quote shown), then call `then` */
  goTo: (k: number, then?: () => void) => void;
};

const label = "font-mono text-xs tracking-[0.2em] uppercase";

/**
 * The recommendations on a bent track (after the Warp Cards build prompt, in Arij's style): one card in the middle,
 * flat, its quote rising in line by line; its neighbours curl away at the sides, smeared, with a slight colour
 * split. It plays by itself, a card every 4.1 s, and stops only while it's off screen, while a card is open
 * (`held`), with "Pause the cards" (WCAG 2.2.2) and with the hero's Pause motion. Click the middle
 * card to open it; click a side card and the track glides it to the middle, then opens it.
 * The canvas is a picture (aria-hidden): every word is also real text, in the name buttons and the open card.
 * Reduced motion: one still, the first card settled; choosing a card jumps straight to it.
 */
export function WarpTrack({
  recs,
  held,
  onOpen,
  onMiddle,
  ref,
}: {
  recs: readonly Recommendation[];
  /** a card is open: the track holds still */
  held: boolean;
  onOpen: (k: number) => void;
  /** the card in the middle changed (for the names above the track) */
  onMiddle?: (k: number) => void;
  ref?: Ref<WarpTrackHandle>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const clock = useRef(0);
  const tween = useRef<{
    from: number;
    to: number;
    at: number;
    then?: () => void;
  } | null>(null);
  const run = useRef({ playing: true, inView: false, held, reduced: false });
  const middle = useRef(0);
  const report = useRef(onMiddle);
  useEffect(() => {
    report.current = onMiddle;
  }, [onMiddle]);
  const [playing, setPlaying] = useState(true);
  const [motion, setMotion] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    run.current.held = held;
  }, [held]);
  useEffect(() => {
    run.current.playing = playing;
  }, [playing]);

  // Start the engine once the fonts are in (at most 3 s), then play: a frame loop that only draws while it moves
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    run.current.reduced = reduced;
    setMotion(!reduced);
    let cancelled = false;
    let raf = 0;
    let io: IntersectionObserver | null = null;
    const fonts = Promise.race([
      Promise.all(
        ["600 20px Geist", "500 28px Geist", '500 12px "IBM Plex Mono"'].map(
          (f) => document.fonts?.load(f),
        ),
      ),
      new Promise((done) => setTimeout(done, 3000)),
    ]).catch(() => undefined);
    void fonts.then(() => {
      if (cancelled) return;
      const e = createEngine(cv, recs);
      if (!e) return;
      engine.current = e;
      // start with the first quote already rising in, so the track never opens on an empty card
      clock.current = reduced ? settledAt(0) : 1;
      e.draw(clock.current);
      setReady(true);
      if (reduced) return;
      io = new IntersectionObserver(
        ([entry]) => (run.current.inView = !!entry?.isIntersecting),
      );
      io.observe(cv);
      let last = performance.now();
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const tw = tween.current;
        if (tw) {
          const k = Math.min(1, (now - tw.at) / (GLIDE_S * 1000));
          const ease =
            k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          clock.current = tw.from + (tw.to - tw.from) * ease;
          e.draw(clock.current);
          if (k >= 1) {
            tween.current = null;
            middle.current = middleCard(clock.current);
            report.current?.(middle.current);
            tw.then?.();
          }
          return;
        }
        const r = run.current;
        const paused =
          document.documentElement.hasAttribute("data-motion-paused");
        if (!r.playing || !r.inView || r.held || paused) return;
        clock.current += dt;
        e.draw(clock.current);
        const m = middleCard(clock.current);
        if (m !== middle.current) {
          middle.current = m;
          report.current?.(m);
        }
      };
      raf = requestAnimationFrame(frame);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io?.disconnect();
      engine.current?.dispose();
      engine.current = null;
    };
  }, [recs]);

  useImperativeHandle(ref, () => ({
    goTo(k, then) {
      const e = engine.current;
      // the same moment in the loop nearest to where the track is now
      const base = settledAt(k);
      const to = base + Math.round((clock.current - base) / LOOP) * LOOP;
      if (!e || run.current.reduced) {
        clock.current = to;
        e?.draw(to);
        then?.();
        return;
      }
      tween.current = { from: clock.current, to, at: performance.now(), then };
    },
  }));

  /** A click on the track: the middle card opens; a side card glides to the middle first */
  const onClick = (ev: PointerEvent<HTMLDivElement>) => {
    const zoom = ev.currentTarget.querySelector(".warp-zoom");
    const box = (zoom ?? ev.currentTarget).getBoundingClientRect();
    const x = ((ev.clientX - box.left) / box.width) * STAGE - STAGE / 2;
    const mid = middleCard(clock.current);
    const n = recs.length;
    if (Math.abs(x) <= 200) return onOpen(mid);
    const k = (mid + (x < 0 ? -1 : 1) + n) % n;
    tween.current = null;
    const base = settledAt(k);
    const to = base + Math.round((clock.current - base) / LOOP) * LOOP;
    if (run.current.reduced || !engine.current) {
      clock.current = to;
      engine.current?.draw(to);
      onOpen(k);
    } else
      tween.current = {
        from: clock.current,
        to,
        at: performance.now(),
        then: () => onOpen(k),
      };
  };

  return (
    <div className="grid gap-4">
      {/* the stage: the middle band of the 1080 square, cut top and bottom where the bent cards run off */}
      <div
        aria-hidden="true"
        data-testid="warp-stage"
        data-ready={ready}
        onPointerUp={onClick}
        className="relative mx-auto w-full max-w-[1080px] cursor-pointer overflow-hidden"
      >
        {/* phones: zoomed in on the middle card (the stage drawn 2.3× the screen's width, centred), so
            its quote is big enough to read; the bent neighbours run off the edges */}
        <div
          className="warp-zoom relative"
          style={{ aspectRatio: `${STAGE} / ${SHOWN_H}` }}
        >
          <canvas
            ref={canvas}
            width={BUFFER}
            height={BUFFER}
            className="absolute left-0 w-full"
            style={{
              top: `${(-(STAGE - SHOWN_H) / 2 / SHOWN_H) * 100}%`,
              height: `${(STAGE / SHOWN_H) * 100}%`,
            }}
          />
        </div>
      </div>
      {motion && (
        <button
          type="button"
          aria-pressed={!playing}
          onClick={() => setPlaying((p) => !p)}
          className={cn(
            label,
            "inline-flex min-h-11 items-center gap-2 justify-self-center border border-neutral-950/30 px-4 text-neutral-800 transition-colors hover:border-neutral-950",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950",
          )}
        >
          <span aria-hidden="true" className="text-[#ff0045]">
            {playing ? "❚❚" : "▶"}
          </span>
          {playing ? "Pause the cards" : "Play the cards"}
        </button>
      )}
    </div>
  );
}
