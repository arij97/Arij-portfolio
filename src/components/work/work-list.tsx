"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { AskAboutProject } from "./ask-about-project";
import { PROJECTS, type Project } from "./projects";
import { pathPoint, type Point } from "./work-path";
import { WorkShot } from "./work-shot";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad3 = (v: number) => String(v).padStart(3, "0");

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
}: {
  project: Project;
  index: number;
  onClose: () => void;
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
        >
          <span className={cn(label, "text-neutral-600")}>Case study soon</span>
          <AskAboutProject title={project.title} />
        </div>
      </div>
    </div>
  );
}

/** Card width by importance: the featured projects take more room (one column on phones). */
const WIDTH: Record<Project["weight"], string> = {
  featured: "md:w-[68%]",
  medium: "md:w-[56%]",
  compact: "md:w-[46%]",
};

/**
 * Selected work: the projects stacked down the page from most to least important, alternating
 * sides, with the pink focus square from the hero travelling between them as you scroll (inspired
 * by a scroll-drawn path, but only the square moves: no line). It runs down the outer edge of the
 * project you're reading, then curves across the gap to the next one's opposite edge, never over a
 * card. That project is in focus (sharp preview); the others' previews stay soft.
 * Titles are always sharp. Any card opens its case study in a popover.
 * Reduced motion: the square snaps to the project in view instead of gliding.
 */
export function WorkList() {
  const list = useRef<HTMLOListElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const square = useRef<HTMLDivElement>(null);
  const corners = useRef<Point[]>([]);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setStill(reduced);
  }, []);

  // The corners the square lands on (outer top corner of each card), and the square following the
  // middle of the screen between them.
  useLayoutEffect(() => {
    let frame = 0;
    const measure = () => {
      // Two points per card: the top and bottom of its outer edge (left edge for cards on the
      // left, right edge for cards on the right). The list is the cards' offset parent.
      corners.current = items.current.flatMap((li, i) => {
        const card = li?.firstElementChild as HTMLElement | null;
        if (!card) return [];
        const x = card.offsetLeft + (i % 2 === 0 ? 0 : card.offsetWidth);
        return [
          { x, y: card.offsetTop },
          { x, y: card.offsetTop + card.offsetHeight },
        ];
      });
    };
    const follow = () => {
      frame = 0;
      measure(); // five cards: cheap, and never stale after fonts, images or the page resizing
      const ol = list.current;
      const sq = square.current;
      // No layout yet (or none at all, as in tests): nothing to follow
      if (!ol || !sq || !corners.current.some((c) => c.y > 0)) return;
      const reading = window.innerHeight * 0.45 - ol.getBoundingClientRect().top;
      const p = pathPoint(corners.current, reading);
      const card = Math.floor(p.index / 2);
      // Reduced motion: it sits on the top corner of the project in view
      const at = still ? corners.current[card * 2]! : p;
      sq.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
      setActive(card);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(follow);
    };
    follow();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    if (list.current) watch?.observe(list.current);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      watch?.disconnect();
    };
  }, [still]);

  const close = () => {
    setOpen(null);
    opener.current?.focus();
  };

  return (
    <div data-testid="work-path" data-motion={still ? "still" : "moving"} className="relative">
      {/* The focus square (decorative): rides the projects' edges as you scroll */}
      <div
        ref={square}
        data-testid="work-square"
        aria-hidden="true"
        className="work-square pointer-events-none absolute top-0 left-0 z-10 size-8 border-2 border-brand"
      />
      <ol ref={list} aria-label="Projects" className="relative grid gap-20 md:gap-28">
        {PROJECTS.map((p, i) => (
          <li
            key={p.title}
            ref={(el) => {
              items.current[i] = el;
            }}
            data-active={i === active}
            className={cn("work-item flex", i % 2 === 0 ? "justify-start" : "justify-end")}
          >
            <article className={cn("relative grid w-full gap-4 border border-black/25 p-5 text-neutral-950 sm:p-7", WIDTH[p.weight])}>
              <div className={cn("flex items-baseline justify-between gap-4", label)}>
                <span>{pad3(i + 1)}</span>
                <span className="text-right text-neutral-600">{p.tag}</span>
              </div>
              <h3 className="font-display text-2xl leading-tight font-extrabold uppercase [font-stretch:75%] sm:text-3xl">
                {p.title}
              </h3>
              <WorkShot project={p} featured={p.weight === "featured"} className="work-item-shot aspect-[16/9] w-full" />
              {/* The card opens its case study */}
              <button
                type="button"
                aria-label={`Open case study: ${p.title}`}
                aria-haspopup="dialog"
                onClick={(e) => {
                  opener.current = e.currentTarget;
                  setOpen(i);
                }}
                className="absolute inset-0 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-neutral-950"
              />
            </article>
          </li>
        ))}
      </ol>

      {open !== null && <CaseStudy project={PROJECTS[open]!} index={open} onClose={close} />}
    </div>
  );
}
