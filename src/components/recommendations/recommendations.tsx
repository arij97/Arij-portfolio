"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { RECOMMENDATIONS } from "./recommendations-data";
import { WarpTrack, type WarpTrackHandle } from "./warp/warp-track";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");
/** [DRAFT COPY] */
const HEADING = "What people say about me";
/** [DRAFT COPY] what to do, said plainly */
export const REC_HINT = `${RECOMMENDATIONS.length} people, in their own words. Pick a card to read it in full.`;

/** Motion allowed (the headline filling in) and wide enough to lay the open card over the track */
function useMotion() {
  const [state, setState] = useState({ motion: false, wide: false });
  useEffect(() => {
    const mm = window.matchMedia;
    if (typeof mm !== "function") return;
    const read = () => setState({ motion: !mm("(prefers-reduced-motion: reduce)").matches, wide: mm("(min-width: 768px)").matches });
    read();
    const wide = mm("(min-width: 768px)");
    wide.addEventListener?.("change", read);
    return () => wide.removeEventListener?.("change", read);
  }, []);
  return state;
}

/**
 * The headline, styled like every section title; its letters fill in white one by one as you scroll down to it
 * (and empty again as you scroll back up). Read once as the heading. Reduced motion: simply white.
 */
function FillHeading({ motion }: { motion: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const h = ref.current;
    if (!h) return;
    const spans = [...h.querySelectorAll<HTMLElement>("[data-letter]")];
    if (!motion) {
      spans.forEach((s) => (s.dataset.lit = ""));
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = h.getBoundingClientRect();
      const vh = window.innerHeight;
      // from its top at 90% of the screen to its bottom at 40%
      const p = Math.min(1, Math.max(0, (vh * 0.9 - box.top) / (vh * 0.5 + box.height)));
      const lit = Math.round(p * spans.length);
      spans.forEach((s, i) => {
        if (i < lit) s.dataset.lit = "";
        else delete s.dataset.lit;
      });
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
    };
  }, [motion]);

  return (
    <h2 ref={ref} id="recommendations-heading" className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl">
      <span className="sr-only">{HEADING}</span>
      <span aria-hidden="true">
        {HEADING.split(" ").map((word, w, words) => {
          return (
            <span key={w}>
              <span className="whitespace-nowrap">
                {[...word].map((ch, i) => (
                  <span key={i} data-letter="" className="rec-fill">
                    {ch}
                  </span>
                ))}
              </span>
              {w < words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </span>
    </h2>
  );
}

/**
 * Recommendations, right under Selected work, on the page's own background (no pink). The title fills in as you
 * scroll to it. Below, the people who recommended Arij ride a bent track (warp/warp-track.tsx, after the Warp
 * Cards build prompt): the middle card flat, its quote rising in, the neighbours curling away. It plays
 * by itself; the names sit on top, the one in the middle lit as it goes. Click a card, or a name, and it opens sharp: the full recommendation as real text, ← and → (buttons
 * or arrow keys) to move on, "Back to all" (or Esc) to return, focus going back where it came from.
 * Accessible: the moving track is a picture; every word is real text in the name buttons and the open card; the
 * track has its own pause and holds still while a card is open. Reduced motion: one still frame.
 */
export function Recommendations() {
  const { motion, wide } = useMotion();
  const n = RECOMMENDATIONS.length;
  const [open, setOpen] = useState<number | null>(null);
  /** the card in the middle of the track right now */
  const [current, setCurrent] = useState(0);
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const reader = useRef<HTMLDivElement>(null);
  const track = useRef<WarpTrackHandle>(null);
  /** where focus goes back to when the card is put down: its name button */
  const lastOpened = useRef<number | null>(null);

  useEffect(() => {
    if (open !== null) {
      lastOpened.current = open;
      reader.current?.focus({ preventScroll: true });
      reader.current?.scrollIntoView?.({ block: "nearest", behavior: motion ? "smooth" : "auto" });
    } else if (lastOpened.current !== null) {
      names.current[lastOpened.current]?.focus({ preventScroll: true });
      lastOpened.current = null;
    }
  }, [open, motion]);

  const show = (k: number) => {
    setOpen(k);
    track.current?.goTo(k);
  };
  const go = (d: 1 | -1) => {
    if (open === null) return;
    show((open + d + n) % n);
  };
  const onReaderKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") setOpen(null);
    else if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else return;
    e.preventDefault();
  };

  const rec = open === null ? null : RECOMMENDATIONS[open]!;

  return (
    <div className="tone-light relative z-20 bg-neutral-50">
      <section
        id="recommendations"
        aria-labelledby="recommendations-heading"
        data-open={open !== null}
        className="tone-light sheet-rise relative scroll-mt-20 overflow-hidden bg-white px-4 py-24 text-neutral-950 sm:px-10 sm:py-32"
      >
        <div className="mb-10 grid gap-4">
          <p className={cn(label, "text-neutral-600")}>In their words</p>
          <FillHeading motion={motion} />
          <p className="max-w-[46ch] text-lg text-neutral-700">{REC_HINT}</p>
        </div>

        {/* the names, on top of the cards: the one in the middle of the track is lit as it plays; each is a
            real button, the way in for keyboards and screen readers (and anyone) */}
        <ol aria-label="Recommendations" className="mb-6 flex flex-wrap justify-center gap-2">
          {RECOMMENDATIONS.map((r, k) => (
            <li key={r.name}>
              <button
                ref={(el) => {
                  names.current[k] = el;
                }}
                type="button"
                aria-label={`Read ${r.name}'s recommendation`}
                aria-expanded={open === k}
                aria-current={current === k ? "true" : undefined}
                onClick={() => show(k)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 border px-4 text-sm transition-colors",
                  open === k
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : current === k
                      ? "border-neutral-950 bg-white font-medium"
                      : "border-neutral-950/20 hover:border-neutral-950",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950",
                )}
              >
                <span aria-hidden="true" className="text-brand-ink font-mono text-xs">
                  {pad(k + 1)}
                </span>
                {r.name}
              </button>
            </li>
          ))}
        </ol>
        <div className="relative -mx-4 sm:-mx-10">
          <WarpTrack ref={track} recs={RECOMMENDATIONS} held={open !== null} onOpen={show} onMiddle={setCurrent} />

          {/* the card picked up: sharp, over the track (wide screens) or under it (phones) */}
          {rec && open !== null && (
            <div
              ref={reader}
              key={open}
              role="region"
              aria-label={`Recommendation from ${rec.name}`}
              tabIndex={-1}
              onKeyDown={onReaderKey}
              data-testid="rec-reader"
              className={cn(
                "rec-reader z-30 grid gap-6 overflow-y-auto border border-neutral-950 bg-white p-6 text-neutral-950 outline-none sm:p-10",
                "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950",
                wide ? "absolute top-1/2 left-1/2 max-h-[calc(100%-1rem)] w-[min(46rem,calc(100%-5rem))] -translate-x-1/2 -translate-y-1/2" : "mx-4 mt-6 scroll-mt-24",
              )}
            >
              <span aria-hidden="true" className="-mb-8 font-display text-7xl leading-none font-extrabold text-[#ff0045]">
                “
              </span>
              <blockquote className="grid gap-4">
                {rec.text.map((para, k) => (
                  <p
                    key={k}
                    className={cn("rec-line", k === 0 ? "text-xl leading-snug sm:text-2xl" : "text-base leading-relaxed sm:text-lg")}
                    style={{ "--i": k } as CSSProperties}
                  >
                    {para}
                  </p>
                ))}
              </blockquote>
              <div className="rec-line flex items-center gap-3" style={{ "--i": rec.text.length } as CSSProperties}>
                <span aria-hidden="true" className="h-px w-8 bg-neutral-950" />
                <p>
                  <span className="font-medium">{rec.name}</span>
                  <span className="text-neutral-700"> · {rec.role}</span>
                  <span className={cn(label, "block pt-1 text-[11px] text-neutral-700")}>{rec.relationship}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-neutral-950/15 pt-4">
                <button type="button" onClick={() => go(-1)} aria-label="Previous recommendation" className="rec-round">
                  <span aria-hidden="true">←</span>
                </button>
                <span className={cn(label, "tabular-nums")} aria-live="polite">
                  {pad(open + 1)} / {pad(n)}
                </span>
                <button type="button" onClick={() => go(1)} aria-label="Next recommendation" className="rec-round">
                  <span aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(null)}
                  className={cn(
                    label,
                    "ml-auto inline-flex min-h-11 items-center gap-2 border border-neutral-950 px-4 transition-colors hover:bg-neutral-950 hover:text-white",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950",
                  )}
                >
                  Back to all
                </button>
              </div>
            </div>
          )}
        </div>

      </section>
    </div>
  );
}
