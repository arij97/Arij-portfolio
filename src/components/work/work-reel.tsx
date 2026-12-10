"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AskAboutProject } from "./ask-about-project";
import { PROJECTS, type Project } from "./projects";
import { centerAt, indexAt, reelProgress, rest, scrollForSlide, slideDistance } from "./reel-math";
import { WorkShot } from "./work-shot";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");
/** Scroll distance per project while the reel is pinned (vh). */
const STEP_VH = 70;

type Mode = "list" | "swipe" | "reel";

/**
 * Which reel this device gets:
 * - list: no JS yet, or reduced motion. Every project sharp, one under another.
 * - reel: wide and tall enough. The section pins and projects slide past as you scroll.
 * - swipe: phones and short screens. A row you swipe, snapping one project at a time.
 */
function useMode(): Mode {
  const [mode, setMode] = useState<Mode>("list");
  useEffect(() => {
    const mm = window.matchMedia;
    if (!mm) return;
    const decide = (): Mode =>
      mm("(prefers-reduced-motion: reduce)").matches
        ? "list"
        : mm("(min-width: 768px) and (min-height: 640px)").matches
          ? "reel"
          : "swipe";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setMode(decide());
    const onResize = () => setMode(decide());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return mode;
}

/** "Case study soon" (honest state, no dead links) plus a way to unblur the project now. */
function Soon({ project }: { project: Project }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <span className={cn(label, "text-neutral-600")}>Case study soon</span>
      <AskAboutProject title={project.title} />
    </div>
  );
}

/** Blur → (Explore →) Focus: the problem in grey, the outcome in black. */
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
    <dl className="grid gap-3">
      {rows.map(([term, text]) => {
        const strong = term === "Focus" ? "text-neutral-950" : "text-neutral-600";
        return (
          <div key={term} className="grid gap-1">
            <dt className={cn(label, strong)}>{term}</dt>
            <dd className={cn("leading-relaxed", strong)}>{text}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/**
 * Importance shows in size: the featured projects (ClearCompany, KORA) get the biggest slides,
 * biggest titles and the full Blur → Explore → Focus story; the others are smaller and shorter.
 */
const SIZE = {
  reel: {
    featured: "w-[min(68vw,70rem)]",
    medium: "w-[min(50vw,50rem)]",
    compact: "w-[min(42vw,42rem)]",
  },
  swipe: { featured: "w-[86vw]", medium: "w-[74vw]", compact: "w-[70vw]" },
  title: {
    featured: "text-4xl lg:text-5xl",
    medium: "text-3xl",
    compact: "text-2xl",
  },
} as const;

/** One project: its screenshot slot, then the story. */
function Slide({
  project,
  index,
  mode,
  sharp,
  slideRef,
}: {
  project: Project;
  index: number;
  mode: Mode;
  sharp?: boolean;
  slideRef: (el: HTMLElement | null) => void;
}) {
  const id = `work-${index}`;
  return (
    <article
      ref={slideRef}
      aria-labelledby={id}
      data-sharp={sharp}
      data-weight={project.weight}
      className={cn(
        "reel-slide grid gap-6 bg-neutral-50",
        mode === "list" && "border-t border-black/15 pt-8 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-12",
        mode === "reel" && cn(SIZE.reel[project.weight], "shrink-0 grid-cols-[1.15fr_1fr] items-center gap-10"),
        mode === "swipe" && cn(SIZE.swipe[project.weight], "shrink-0 snap-center content-start"),
      )}
    >
      <WorkShot
        project={project}
        featured={project.weight === "featured"}
        top={index === 0}
        className={cn("reel-shot", mode === "swipe" ? "aspect-[16/10]" : "aspect-[4/3]")}
      />
      <div className="flex flex-col gap-5">
        <p className={cn(label, "flex items-center gap-2 text-neutral-950")}>
          {project.weight === "featured" && <span aria-hidden="true" className="size-2 bg-brand" />}
          {pad(index + 1)}
          {project.weight === "featured" && " · Featured"}
        </p>
        <div className="grid gap-2">
          <h3
            id={id}
            className={cn(
              "font-display leading-[0.95] font-extrabold uppercase [font-stretch:75%]",
              SIZE.title[project.weight],
            )}
          >
            {project.title}
          </h3>
          <p className={cn(label, "text-neutral-600")}>{project.tag}</p>
        </div>
        <Story project={project} />
        <Soon project={project} />
      </div>
    </article>
  );
}

/** "01 / 05" and a thin red line for how far through the projects you are (visual only). */
function Counter({ active, bar }: { active: number; bar: React.RefObject<HTMLSpanElement | null> }) {
  return (
    <div aria-hidden="true" className={cn(label, "flex items-center gap-4 text-neutral-950")}>
      <span data-testid="reel-counter">
        {pad(active + 1)} / {pad(PROJECTS.length)}
      </span>
      <span className="relative h-px w-24 bg-black/15 sm:w-40">
        <span
          ref={bar}
          className="absolute inset-0 origin-left bg-brand"
          style={{ transform: "scaleX(0)" }}
        />
      </span>
    </div>
  );
}

/**
 * Selected work as a focus reel. Only the project in the middle is sharp, framed in red; the
 * ones beside it wait blurred and slightly smaller, then come into focus as they arrive.
 * Keyboard: tabbing into a project brings it to the middle. Reduced motion: a plain list.
 * Styles: globals.css (.reel-slide, --d is the distance from the middle).
 */
export function WorkReel() {
  const mode = useMode();
  const n = PROJECTS.length;
  const run = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const slides = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);

  // Pinned reel and swipe row: one frame per scroll, moving the track and softening the sides
  useEffect(() => {
    if (mode === "list") return;
    const els = slides.current;
    let frame = 0;
    const paint = () => {
      frame = 0;
      if (!els[0]) return;
      // Slides differ in width, so move between their centres
      const centers = els.map((el) => (el ? el.offsetLeft + el.offsetWidth / 2 : 0));
      let shown = 0;
      if (mode === "reel") {
        const box = run.current?.getBoundingClientRect();
        const t = track.current;
        if (!box || !t) return;
        shown = rest(reelProgress(box.top, box.height, window.innerHeight) * (n - 1));
        const x = t.parentElement!.clientWidth / 2 - centerAt(centers, shown);
        t.style.transform = `translate3d(${x}px, 0, 0)`;
      } else if (row.current) {
        shown = indexAt(centers, row.current.scrollLeft + row.current.clientWidth / 2);
      }
      els.forEach((el, k) => el?.style.setProperty("--d", String(slideDistance(k, shown))));
      if (bar.current) bar.current.style.transform = `scaleX(${n > 1 ? shown / (n - 1) : 1})`;
      setActive(Math.round(shown));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    const target: EventTarget = mode === "swipe" && row.current ? row.current : window;
    target.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      els.forEach((el) => el?.style.removeProperty("--d"));
    };
  }, [mode, n]);

  // Keyboard: focus landing in a project brings it to the middle
  const onFocus = (e: React.FocusEvent) => {
    const k = slides.current.findIndex((el) => el?.contains(e.target as Node));
    if (k < 0 || k === active) return;
    // After the browser's own scroll-to-focus, so ours wins
    const go = () => {
      const el = slides.current[k];
      if (mode === "reel" && run.current) {
        const box = run.current.getBoundingClientRect();
        window.scrollTo({
          top: scrollForSlide(k, n, box.top + window.scrollY, box.height, window.innerHeight),
        });
      } else if (mode === "swipe" && row.current && el) {
        row.current.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - row.current.clientWidth / 2 });
      }
    };
    go();
    requestAnimationFrame(go);
  };

  const items = PROJECTS.map((p, i) => (
    <Slide
      key={p.title}
      project={p}
      index={i}
      mode={mode}
      sharp={mode === "list" ? undefined : i === active}
      slideRef={(el) => {
        slides.current[i] = el;
      }}
    />
  ));

  if (mode === "reel") {
    return (
      <div data-testid="work-reel" data-mode={mode} onFocus={onFocus} className="-mx-4 sm:-mx-10">
        <div
          ref={run}
          data-testid="reel-run"
          className="relative"
          style={{ height: `calc(100svh + ${(n - 1) * STEP_VH}vh)` }}
        >
          {/* clip, not hidden: focus can't scroll it sideways behind our back */}
          <div className="sticky top-0 flex h-svh flex-col justify-center gap-8 overflow-clip pt-16">
            <div ref={track} className="relative flex w-max gap-[6vw] will-change-transform">
              {items}
            </div>
            <div className="px-10">
              <Counter active={active} bar={bar} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "swipe") {
    return (
      <div data-testid="work-reel" data-mode={mode} onFocus={onFocus} className="-mx-4 grid gap-6 sm:-mx-10">
        <div
          ref={row}
          role="region"
          aria-label="Projects, swipe sideways"
          tabIndex={0}
          className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto px-[8vw] py-3 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-950"
        >
          {items}
        </div>
        <div className="px-4 sm:px-10">
          <Counter active={active} bar={bar} />
        </div>
      </div>
    );
  }

  return (
    <div data-testid="work-reel" data-mode={mode} className="grid gap-16">
      {items}
    </div>
  );
}
