"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Step } from "./approach-data";
import { foldVars, reveal, stepClock } from "./fold";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");

/**
 * A leaf face's content drawn three times: sharp (the real content), then a soft and a hard blurred
 * copy (decorative, inert), masked so the blur grows toward the leaf's free edge. `--k` (set on the
 * face) is how blurred it is right now; the copies only fade in once it's blurring, so the text is
 * never drawn three times while sharp.
 */
function Blur({ children, edge }: { children: ReactNode; edge: "left" | "right" }) {
  return (
    <>
      <span className="duo-layer">{children}</span>
      <span aria-hidden="true" inert className={cn("duo-layer duo-blur duo-soft", `duo-edge-${edge}`)}>
        {children}
      </span>
      <span aria-hidden="true" inert className={cn("duo-layer duo-blur duo-hard", `duo-edge-${edge}`)}>
        {children}
      </span>
    </>
  );
}

/**
 * One Approach step as a duo card (after Uberdesigner's duo-card brief, in Arij's design). Folded
 * it's a portrait card: the step's number, title and line on its tone (black, violet or grey).
 * Opening it, the cover swings toward you in 3D and lands on the left, blurring toward its free
 * edge as it stands up, while the inside turns from black to violet and the card widens to a
 * spread, re-centred; the step's proof rises in on the right page, row by row, each in a glass
 * circle. Closing plays it backwards; a click mid-way turns it round.
 * Accessible: the title is a real heading and the line a paragraph (on the cover, always in the
 * reading order); the proof is a real list, hidden and inert while folded; a real "Open / Close"
 * button below the card (aria-expanded, aria-controls) works with the keyboard, and the whole card
 * also answers a click. The decorative copies (inside page, blurred layers) are hidden from
 * assistive tech. Text is white on black or violet (≥ 9:1), black on grey.
 */
export function DuoCard({
  step,
  i,
  cover,
  open,
  onToggle,
  onSpread,
}: {
  step: Step;
  i: number;
  /** the cover's colours (tone classes) */
  cover: string;
  open: boolean;
  onToggle: () => void;
  /** reports the card's width as it opens (0 one leaf → 1 two), for the row to make room */
  onSpread: (i: number, spread: number) => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const proofId = `approach-proof-${i}`;

  // the fold: a clock eased toward open / folded; everything else follows from its angle
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    let frame = 0;
    let last = performance.now();
    const apply = () => {
      const v = foldVars(clock.current);
      el.style.setProperty("--turn", `${v.turn}deg`);
      el.style.setProperty("--spread", String(v.spread));
      el.style.setProperty("--night", String(v.night));
      el.style.setProperty("--blur-cover", String(v.blurCover));
      el.style.setProperty("--blur-inside", String(v.blurInside));
      el.style.setProperty("--hinge-k", String(v.hingeK));
      el.dataset.state = v.state;
      el.querySelectorAll<HTMLElement>("[data-proof]").forEach((row, k) => row.style.setProperty("--reveal", String(reveal(clock.current, k))));
      onSpread(i, v.spread);
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock.current = stepClock(clock.current, open, dt);
      apply();
      if (clock.current !== (open ? 1 : 0)) frame = requestAnimationFrame(tick);
    };
    apply();
    if (clock.current !== (open ? 1 : 0)) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [open, i, onSpread]);

  const words = (
    <>
      <span className="flex items-start gap-3">
        {/* the number, big and pink (decorative) */}
        <span data-station="" aria-hidden="true" className="approach-station shrink-0 overflow-hidden font-display text-5xl leading-[0.8] font-extrabold text-brand [font-stretch:75%]">
          <span className="approach-roll inline-block">{pad(i + 1)}</span>
        </span>
      </span>
    </>
  );

  return (
    <div className="duo grid justify-items-center gap-4">
      <div
        ref={card}
        data-state="folded"
        onClick={onToggle}
        className="duo-card relative cursor-pointer"
      >
        {/* the left leaf: the cover outside, the left page inside */}
        <div className="duo-flap">
          <div className={cn("duo-face duo-cover approach-card", cover)} style={{ "--k": "var(--blur-cover)" } as CSSProperties}>
            <Blur edge="right">
              <span className="grid h-full content-between gap-4 p-5 sm:p-6">
                <span className="grid gap-4">
                  {words}
                  <h3 className="font-display text-3xl leading-[0.95] font-extrabold uppercase [font-stretch:75%]">{step.title}</h3>
                </span>
                <span className="approach-words block text-base leading-relaxed">{step.line}</span>
              </span>
            </Blur>
          </div>
          <div aria-hidden="true" className="duo-face duo-inside tone-fixed text-white" style={{ "--k": "var(--blur-inside)" } as CSSProperties}>
            <Blur edge="left">
              <span className="grid h-full content-between gap-4 p-5 sm:p-6">
                <span className="grid gap-3">
                  <span className={cn(label, "text-white/70")}>Step {pad(i + 1)}</span>
                  <span className="font-display text-3xl leading-[0.95] font-extrabold uppercase [font-stretch:75%]">{step.title}</span>
                </span>
                <span className="block text-base leading-relaxed text-white/90">{step.line}</span>
              </span>
            </Blur>
          </div>
        </div>

        {/* the right page: where this shows up in Arij's work */}
        <div id={proofId} className="duo-right tone-fixed text-white" aria-hidden={!open} inert={!open}>
          <span className="relative grid h-full content-start gap-4 p-5 sm:p-6">
            <span className={cn(label, "text-white/70")}>Where this shows up</span>
            <ul aria-label="Where this shows up" className="grid gap-4">
              {step.proof.map((p, k) => (
                <li key={p} data-proof="" style={{ "--i": k } as CSSProperties} className="duo-proof flex items-center gap-3">
                  <span aria-hidden="true" className="duo-glass grid size-11 shrink-0 place-items-center rounded-full font-mono text-sm">
                    {pad(k + 1)}
                  </span>
                  <span className="text-sm leading-snug">{p}</span>
                </li>
              ))}
            </ul>
          </span>
        </div>
      </div>

      {/* the real control: works with the keyboard and screen readers */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={proofId}
        onClick={onToggle}
        className={cn(
          label,
          "inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-950/25 bg-white px-4 text-neutral-950 transition-colors hover:border-neutral-950",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950",
        )}
      >
        {open ? "Close" : "Open"} <span className="sr-only">{step.title}</span>
        <span aria-hidden="true" className="text-brand">
          {open ? "←" : "→"}
        </span>
      </button>
    </div>
  );
}
