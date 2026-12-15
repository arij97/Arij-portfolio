"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn } from "@/lib/utils";
import { AskAboutProject } from "./ask-about-project";
import { PROJECTS, type Project } from "./projects";
import { settleIndex, sketchSquare } from "./slider-math";
import { WorkShot } from "./work-shot";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad3 = (v: number) => String(v).padStart(3, "0");
const short = (title: string) => title.split(" · ")[0];

type Pose = "walk" | "idle" | "bounce";

/** Blur → (Explore →) Focus: the problem in grey, the outcome in full ink. */
function Story({ project }: { project: Project }) {
  const rows: [string, string][] =
    project.weight === "featured"
      ? [
          ["Blur", project.blur],
          ["Explore", project.explore],
          ["Focus", project.focus],
        ]
      : [
          ["Blur", project.blur],
          ["Focus", project.focus],
        ];
  return (
    <dl className="grid gap-3 sm:grid-cols-[6rem_1fr] sm:gap-x-6">
      {rows.map(([term, text]) => {
        const tone = term === "Focus" ? "text-neutral-950" : "text-neutral-600";
        return (
          <div key={term} className="contents">
            <dt className={cn(label, tone, "sm:pt-1")}>{term}</dt>
            <dd className={cn("leading-relaxed", tone)}>{text}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/**
 * The case study, in a modal popover: what Arij did (her role, then Blur → Focus), and a way to
 * ask the assistant. Focus goes to its heading and stays inside; Close, Escape or a click on the
 * backdrop closes it.
 */
function CaseStudy({
  project,
  index,
  onClose,
  onAsk,
}: {
  project: Project;
  index: number;
  onClose: () => void;
  onAsk: (on: boolean) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  // Escape closes; Tab stays inside the popover
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panel.current) return;
    const focusable = [...panel.current.querySelectorAll<HTMLElement>("button, [href], [tabindex]:not([tabindex='-1'])")];
    if (!focusable.length) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (e.shiftKey && (document.activeElement === first || document.activeElement === heading.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="case-study fixed inset-0 z-50 grid place-items-center p-0 sm:p-6" onKeyDown={onKeyDown}>
      {/* Backdrop: a click outside closes it */}
      <div aria-hidden="true" className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-study-title"
        className="case-study-panel tone-light relative grid h-full w-full content-start gap-6 overflow-y-auto bg-neutral-50 p-5 text-neutral-950 sm:h-auto sm:max-h-[88svh] sm:max-w-3xl sm:border sm:border-black/15 sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-2">
            <p className={cn(label, "text-neutral-600")}>
              {pad3(index + 1)} · {project.tag}
            </p>
            <h3
              id="case-study-title"
              ref={heading}
              tabIndex={-1}
              className="font-display text-4xl leading-none font-extrabold uppercase outline-none [font-stretch:75%] sm:text-5xl"
            >
              {project.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              label,
              "flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-black/25 px-4 text-neutral-950 hover:border-brand",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950",
            )}
          >
            <span aria-hidden="true" className="size-2 bg-brand" />
            Close
          </button>
        </div>
        <WorkShot project={project} featured={project.weight === "featured"} className="h-48 w-full shrink-0 sm:h-64" />
        <section aria-labelledby="case-study-did" className="grid gap-4">
          <h4 id="case-study-did" className={cn(label, "text-neutral-950")}>
            What I did
          </h4>
          <Story project={project} />
        </section>
        <div
          className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-black/15 pt-4"
          onPointerEnter={() => onAsk(true)}
          onPointerLeave={() => onAsk(false)}
        >
          <span className={cn(label, "text-neutral-600")}>Case study soon</span>
          <AskAboutProject title={project.title} />
        </div>
      </div>
    </div>
  );
}

/**
 * Selected work: Arij's avatar fixed on the left, and on the right a stop-motion slider of the
 * five projects (inspired by low-fps web animation: what you control runs every frame, what reacts
 * to it runs in steps). Drag or swipe the row, or use the buttons and arrow keys; it settles with
 * one project in the pink focus square, which grows bigger; the label cuts in. Cards are plain
 * outlined squares with sharp edges that never wobble.
 * Any card opens its case study in a popover. Reduced motion: no wobble or jitter.
 */
export function WorkList() {
  const viewport = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const opener = useRef<HTMLButtonElement | null>(null);
  const drag = useRef<{ x: number; last: number; t: number; v: number } | null>(null);
  const moved = useRef(false);

  const [active, setActive] = useState(0);
  const [dragPx, setDragPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [x, setX] = useState(0);
  const [square, setSquare] = useState({ w: 0, h: 0 });
  const [still, setStill] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [looking, setLooking] = useState(false);
  const [asking, setAsking] = useState(false);
  const n = PROJECTS.length;

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setStill(reduced);
  }, []);

  // Centre the active card (and follow a drag)
  const place = useCallback(() => {
    const vp = viewport.current;
    const card = items.current[active];
    if (!vp || !card) return;
    setX(vp.clientWidth / 2 - (card.offsetLeft + card.offsetWidth / 2) + dragPx);
    setSquare({ w: card.offsetWidth * 1.16 + 28, h: card.offsetHeight * 1.16 + 28 });
  }, [active, dragPx]);
  useLayoutEffect(() => {
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [place]);

  const go = (i: number) => setActive(Math.max(0, Math.min(n - 1, i)));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, last: e.clientX, t: performance.now(), v: 0 };
    moved.current = false;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) {
      moved.current = true;
      setDragging(true);
    }
    const now = performance.now();
    d.v = (e.clientX - d.last) / Math.max(1, now - d.t);
    d.last = e.clientX;
    d.t = now;
    if (moved.current) setDragPx(dx);
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const card = items.current[active];
    const cardPx = (card?.offsetWidth ?? 260) + 24;
    if (moved.current) go(settleIndex(active, dragPx, d.v, cardPx, n));
    setDragPx(0);
    setDragging(false);
  };
  const onClickCapture = (e: React.MouseEvent) => {
    // A drag isn't a click
    if (moved.current) {
      e.preventDefault();
      e.stopPropagation();
      moved.current = false;
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (open !== null) return;
    if (e.key === "ArrowRight") go(active + 1);
    else if (e.key === "ArrowLeft") go(active - 1);
    else return;
    e.preventDefault();
  };

  const close = () => {
    setOpen(null);
    setAsking(false);
    opener.current?.focus();
  };

  const pose: Pose = still ? "idle" : asking ? "bounce" : looking ? "idle" : "walk";
  const current = PROJECTS[active]!;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.6fr)] lg:gap-12">
      {/* Arij, fixed on this side (decorative) */}
      <div
        data-testid="work-avatar"
        aria-hidden="true"
        data-pose={pose}
        className="work-avatar pointer-events-none flex h-56 items-end justify-center self-start sm:h-72 lg:sticky lg:top-24 lg:h-[min(40rem,calc(100svh-8rem))]"
      >
        <Image
          src="/work/arij-avatar.png"
          alt=""
          width={401}
          height={1200}
          className="h-full w-auto drop-shadow-[0_18px_24px_rgb(0_0_0/0.16)]"
        />
      </div>

      <div
        data-testid="work-slider"
        data-motion={still ? "still" : "moving"}
        onKeyDown={onKeyDown}
        onPointerEnter={(e) => e.pointerType !== "touch" && setLooking(true)}
        onPointerLeave={() => setLooking(false)}
        className="work-slider relative grid gap-4"
      >
        <div
          ref={viewport}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={onClickCapture}
          className="relative h-[24rem] touch-pan-y overflow-hidden select-none sm:h-[30rem]"
        >
          {/* The focus square: hand-drawn, around the card in the middle (decorative) */}
          <svg
            data-testid="slider-square"
            aria-hidden="true"
            viewBox="-4 -4 108 108"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 overflow-visible"
            style={{ width: square.w || 300, height: square.h || 360 }}
          >
            <path d={sketchSquare(1, 0)} fill="none" vectorEffect="non-scaling-stroke" className="stroke-brand" strokeWidth={2.5} strokeLinejoin="round" />
          </svg>

          <ul
            aria-label="Projects"
            className={cn("slider-track absolute top-1/2 left-0 flex items-center gap-6", dragging && "is-dragging")}
            style={{ transform: `translate(${x}px, -50%)` }}
          >
            {PROJECTS.map((p, i) => {
              return (
                <li
                  key={p.title}
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                  data-active={i === active}
                  className="slider-card shrink-0"
                >
                  <article
                    className="relative grid w-[12.5rem] gap-3 border border-black/25 p-4 text-neutral-950 sm:w-[15rem] sm:p-5"
                  >
                    <p className="font-mono text-[11px] tracking-[0.18em] uppercase">{pad3(i + 1)}</p>
                    <h3 className="font-display text-2xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-3xl">
                      {p.title}
                    </h3>
                    <p className="font-mono text-[11px] tracking-[0.12em] uppercase">{p.tag}</p>
                    <WorkShot project={p} featured={p.weight === "featured"} className="aspect-[4/3] w-full" />
                    {/* The card opens its case study (and comes to the middle) */}
                    <button
                      type="button"
                      aria-label={`Open case study: ${p.title}`}
                      aria-haspopup="dialog"
                      onClick={(e) => {
                        opener.current = e.currentTarget;
                        go(i);
                        setOpen(i);
                      }}
                      onFocus={() => go(i)}
                      className="absolute inset-0 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-neutral-950"
                    />
                  </article>
                </li>
              );
            })}
          </ul>
        </div>

        {/* The label for the card in focus: cuts in, no fade (visual) */}
        <div className="flex items-center justify-between gap-4">
          <p data-testid="slider-label" aria-hidden="true" className={cn(label, "text-neutral-950")}>
            <span key={active}>
              {short(current.title)} → {pad3(active + 1)}
            </span>
          </p>
          <p data-testid="slider-live" aria-live="polite" className="sr-only">
            {`Project ${active + 1} of ${n}: ${current.title}`}
          </p>
          <div className="flex gap-2">
            {(
              [
                [-1, "Previous project", "←"],
                [1, "Next project", "→"],
              ] as const
            ).map(([dir, name, arrow]) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                onClick={() => go(active + dir)}
                disabled={active + dir < 0 || active + dir >= n}
                className="grid size-11 place-items-center rounded-full border border-black/25 text-neutral-950 hover:border-brand disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
              >
                <span aria-hidden="true">{arrow}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {open !== null && (
        <CaseStudy project={PROJECTS[open]!} index={open} onClose={close} onAsk={setAsking} />
      )}
    </div>
  );
}
