"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { FocusHeading } from "@/components/focus-heading";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { RECOMMENDATIONS, type Recommendation } from "./recommendations-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const HEADING = "Recommendations";
const HEADING_TYPE =
  "font-display text-[clamp(2rem,10.5vw,3rem)] leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl";
const pad = (v: number) => String(v).padStart(2, "0");
/** Swipe distance (px) that flips to the next card. */
const SWIPE = 50;

/**
 * One recommendation card: the pulled-out line big, who said it, and the full text behind a
 * disclosure. In the deck, `pos` places it in the stack (0 on top, then behind it, then flown out).
 */
function Quote({
  rec,
  pos,
  onSwipe,
}: {
  rec: Recommendation;
  /** Place in the deck: 0 top, 1 and 2 behind, "out" flown away; undefined in the list */
  pos?: 0 | 1 | 2 | "out";
  onSwipe?: (dir: 1 | -1) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const startX = useRef<number | null>(null);
  const inDeck = pos !== undefined;
  const hidden = inDeck && pos !== 0;

  // Leaving the top of the deck closes the full text
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the card leaves the top
    if (hidden) setOpen(false);
  }, [hidden]);

  return (
    <article
      aria-label={`Recommendation from ${rec.name}`}
      aria-hidden={hidden || undefined}
      inert={hidden}
      data-pos={inDeck ? String(pos) : undefined}
      onPointerDown={(e: PointerEvent) => {
        if (inDeck && !hidden) startX.current = e.clientX;
      }}
      onPointerUp={(e: PointerEvent) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) >= SWIPE) onSwipe?.(dx < 0 ? 1 : -1);
      }}
      className={cn(
        "rec-card flex flex-col gap-6 border border-white/15 bg-neutral-950 p-6 sm:p-8",
        inDeck && "rec-deck-card col-start-1 row-start-1 touch-pan-y",
      )}
    >
      {/* The one accent: a big opening mark. It lands first, then the words sharpen in. */}
      <span
        aria-hidden="true"
        className="rec-mark font-display -mb-6 text-6xl leading-none font-extrabold text-brand"
      >
        “
      </span>
      <blockquote className="text-2xl leading-snug text-foreground sm:text-3xl">
        <p>
          {/* Screen readers hear one sentence; the words are visual only */}
          <span className="sr-only">{rec.pull}</span>
          <span aria-hidden="true">
            {rec.pull.split(" ").map((word, i) => (
              <span
                key={i}
                className="rec-word inline-block"
                style={{ "--i": i } as CSSProperties}
              >
                {word}&nbsp;
              </span>
            ))}
          </span>
        </p>
      </blockquote>

      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center border border-white/25 font-mono text-xs tracking-wider text-foreground"
        >
          {rec.initials}
        </span>
        <div className="grid gap-0.5">
          <p className="font-medium text-foreground">{rec.name}</p>
          <p className={cn(label, "text-muted-foreground")}>{rec.role}</p>
          <p className={cn(label, "text-muted-foreground")}>
            {rec.relationship}
          </p>
        </div>
      </div>

      {/* Full text: opens smoothly (grid rows 0fr → 1fr); inert while closed so it's skipped */}
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity,filter] duration-500 ease-out motion-reduce:transition-none",
          open
            ? "grid-rows-[1fr] opacity-100 blur-none"
            : "grid-rows-[0fr] opacity-0 blur-sm",
        )}
      >
        <div className="overflow-hidden">
          <div className="grid gap-3 pb-1 leading-relaxed text-muted-foreground">
            {rec.text.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        // Spoken name starts with the visible words, then says whose (WCAG 2.5.3)
        aria-label={`${open ? "Show less" : "Read full recommendation"} from ${rec.name}`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          label,
          "group/read mt-auto flex min-h-11 w-fit items-center gap-2 text-foreground underline-offset-4 hover:underline",
          "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "size-2 bg-brand transition-transform",
            open && "rotate-45",
          )}
        />
        <span aria-hidden>{open ? "Show less" : "Read full recommendation"}</span>
      </button>
    </article>
  );
}

/** Deck when motion is allowed; a plain list with reduced motion (and before JS runs). */
function useDeck(): boolean {
  const [deck, setDeck] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    if (typeof window.matchMedia === "function" && !reduced) setDeck(true);
  }, []);
  return deck;
}

/**
 * The deck: one recommendation at a time, the next ones stacked behind it. Next / Previous,
 * arrow keys or a sideways swipe flip the top card away and bring the next into focus; a
 * polite live region says which one is showing. Reduced motion: every card in a list.
 */
function Deck() {
  const deck = useDeck();
  const [active, setActive] = useState(0);
  const n = RECOMMENDATIONS.length;
  const go = (dir: 1 | -1) => setActive((a) => (a + dir + n) % n);
  const posOf = (i: number): 0 | 1 | 2 | "out" => {
    const off = (i - active + n) % n;
    return off === n - 1 ? "out" : off === 0 ? 0 : off === 1 ? 1 : 2;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else return;
    e.preventDefault();
  };
  const current = RECOMMENDATIONS[active]!;

  return (
    <div
      data-testid="rec-deck"
      data-mode={deck ? "deck" : "list"}
      onKeyDown={deck ? onKey : undefined}
      className={cn(deck ? "mx-auto grid max-w-3xl gap-8" : "grid gap-6 lg:grid-cols-2 lg:gap-8")}
    >
      {deck ? (
        <>
          <div className="rec-stack grid">
            {RECOMMENDATIONS.map((rec, i) => (
              <Quote key={rec.name} rec={rec} pos={posOf(i)} onSwipe={go} />
            ))}
          </div>
          <div className="flex items-center justify-between gap-4">
            <p data-testid="rec-counter" aria-hidden="true" className={cn(label, "text-foreground")}>
              {pad(active + 1)} / {pad(n)}
            </p>
            <p data-testid="rec-live" aria-live="polite" className="sr-only">
              {`${active + 1} of ${n}: ${current.name}`}
            </p>
            <div className="flex gap-2">
              {(
                [
                  [-1, "Previous recommendation", "←"],
                  [1, "Next recommendation", "→"],
                ] as const
              ).map(([dir, name, arrow]) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  onClick={() => go(dir)}
                  className="grid size-11 place-items-center rounded-full border border-white/30 text-foreground transition-colors hover:border-brand hover:bg-brand hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span aria-hidden="true">{arrow}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        RECOMMENDATIONS.map((rec) => <Quote key={rec.name} rec={rec} />)
      )}
    </div>
  );
}

/**
 * Recommendations, right under Selected work: a deck of focus quotes on black (no glow behind
 * the text: contrast), with the hero's focus square on the heading. Arrival: the black sheet
 * rises over Work (globals.css .sheet-rise) and the heading writes in letter by letter.
 */
export function Recommendations() {
  const head = useRef<HTMLDivElement>(null);
  const headFocus = useComesIntoFocus(head);

  return (
    // Off-white behind the sheet, so its rounded top edge shows against Work while it rises
    <div className="tone-light relative z-20 bg-neutral-50">
      <section
        id="recommendations"
        aria-labelledby="recommendations-heading"
        className="tone-dark sheet-rise relative scroll-mt-20 bg-black px-4 py-24 text-foreground sm:px-10 sm:py-32"
      >
        <div
          ref={head}
          data-focus={headFocus}
          className="rec-head mb-14 grid gap-3"
        >
          <p className={cn(label, "text-muted-foreground")}>In their words</p>
          <FocusHeading
            id="recommendations-heading"
            className={HEADING_TYPE}
            squareClassName="size-[clamp(2rem,6vw,4rem)]"
            testIdPrefix="rec"
          >
            <span className="sr-only">{HEADING}</span>
            {/* One unbreakable word: the letters animate on their own but never wrap apart */}
            <span aria-hidden="true" className="whitespace-nowrap">
              {[...HEADING].map((ch, i) => (
                <span
                  key={i}
                  className="rec-letter inline-block"
                  style={{ "--i": i } as CSSProperties}
                >
                  {ch}
                </span>
              ))}
            </span>
          </FocusHeading>
        </div>
        <Deck />
      </section>
    </div>
  );
}
