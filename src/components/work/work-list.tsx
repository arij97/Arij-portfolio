"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { AskAboutProject } from "./ask-about-project";
import { FolderClip } from "./folder-clip";
import { PROJECTS, type Project } from "./projects";
import { WorkShot } from "./work-shot";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad3 = (v: number) => String(v).padStart(3, "0");

/** Blur → (Explore →) Focus: the problem in grey, the outcome in full ink. */
function Story({
  project,
  short = false,
  ink = "text-neutral-950",
  muted = "text-neutral-600",
}: {
  project: Project;
  /** Only Blur and Focus (the sheets); the case study shows Explore too for featured work */
  short?: boolean;
  ink?: string;
  muted?: string;
}) {
  const rows: [string, string][] =
    project.weight === "featured" && !short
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
        const tone = term === "Focus" ? ink : muted;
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

const pad2 = (v: number) => String(v).padStart(2, "0");

/** Mouse over a sheet: the "View case" label follows the pointer (CSS variables). */
function follow(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${(e.clientX - r.left + 14).toFixed(0)}px`);
  e.currentTarget.style.setProperty("--my", `${(e.clientY - r.top + 14).toFixed(0)}px`);
}

/**
 * Every sheet is white with black text (16:1; muted text neutral-600, 7.8:1), the same in both themes
 * (.tone-fixed), so nothing on a sheet ever struggles for contrast. The featured ones are held by a
 * black binder clip (folder-clip.tsx) and say "Featured" in words.
 */
const TONES = [
  {
    sheet: "bg-white text-black",
    line: "border-black/20",
    ink: "text-black",
    muted: "text-neutral-600",
    button: "border-black hover:bg-black hover:text-white focus-visible:outline-black",
  },
] as const;

/**
 * Selected work as a stack of project sheets, most to least important. Each sheet is a folder:
 * a tab on top ("Work 01", "Work 02"… side by side), then the project: title, tags, a short
 * Blur → Focus story, "View case" and a large preview. On wider screens the sheets stick as you
 * scroll and each new one slides up over the last, so its tab joins the row of tabs above: the
 * stack is the timeline. Native sticky positioning, so the scroll is never taken over.
 * Colours take turns: white, black, pink. The sheet on top is sharp; covered ones go soft.
 * A click anywhere on a sheet (mouse), or its "View case" button, opens the case study: its own page
 * when it has one (Cortex: the screenshot zooms up into it), otherwise the case study popover.
 * Phones: the sheets simply follow one another. Reduced motion: no sticking (globals.css).
 */
export function WorkList() {
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const router = useRouter();

  // The sheet on top of the stack (on phones: the one crossing the middle of the screen)
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const tops = items.current.map((li) => li?.getBoundingClientRect().top ?? 0);
      // No layout (tests): leave the first one in focus
      if (tops.every((t) => t === 0)) return;
      const line = window.innerHeight * 0.45;
      let top = 0;
      tops.forEach((t, i) => {
        if (t <= line) top = i;
      });
      setActive(top);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // Projects with their own page: have it ready, so the zoom lands on it at once
  useEffect(() => {
    for (const p of PROJECTS) if (p.page) router.prefetch(p.page);
  }, [router]);

  /**
   * A project with its own page: its screenshot grows from the sheet until it fills the screen,
   * the page opens underneath, and the screenshot fades off it. Reduced motion: just the page.
   */
  const zoomInto = (i: number, page: string) => {
    const p = PROJECTS[i]!;
    const from = items.current[i]?.querySelector<HTMLElement>('[data-testid="work-preview"]');
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced || !from || !p.shot || typeof document.body.animate !== "function") {
      router.push(page);
      return;
    }
    const r = from.getBoundingClientRect();
    const zoom = document.createElement("img");
    zoom.src = p.shot.src;
    zoom.alt = "";
    zoom.setAttribute("aria-hidden", "true");
    Object.assign(zoom.style, {
      position: "fixed",
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      objectFit: "cover",
      zIndex: "60",
      pointerEvents: "none",
      borderRadius: "10px",
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.appendChild(zoom);
    const done = () => zoom.remove();
    const grow = zoom.animate(
      [
        { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: "10px" },
        { left: "0px", top: "0px", width: `${window.innerWidth}px`, height: `${window.innerHeight}px`, borderRadius: "0px" },
      ],
      { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" },
    );
    grow.onfinish = () => {
      router.push(page);
      // the page arrives under it; then it fades away
      window.setTimeout(() => {
        const fade = zoom.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: "ease-out", fill: "forwards" });
        fade.onfinish = done;
        fade.oncancel = done;
      }, 350);
    };
    grow.oncancel = done;
  };

  const show = (i: number) => {
    const page = PROJECTS[i]?.page;
    if (page) {
      zoomInto(i, page);
      return;
    }
    opener.current = buttons.current[i] ?? null;
    setOpen(i);
  };
  const close = () => {
    setOpen(null);
    opener.current?.focus();
  };

  return (
    <div data-testid="work-path" className="work-stack relative">
      <ol aria-label="Projects" className="grid gap-16 pt-10 md:gap-[18vh]" style={{ "--tabs": PROJECTS.length } as CSSProperties}>
        {PROJECTS.map((p, i) => {
          const t = TONES[i % TONES.length]!;
          const featured = p.weight === "featured";
          return (
            <li
              key={p.title}
              ref={(el) => {
                items.current[i] = el;
              }}
              id={`work-${i + 1}`}
              data-active={i === active}
              className="work-item work-sheet scroll-mt-24"
              style={{ zIndex: i + 1, "--tab-i": i } as CSSProperties}
            >
              {/* Mouse users can click anywhere on the sheet; keyboard and screen readers use the
                  "View case" button inside, which does the same */}
              <article
                onClick={() => show(i)}
                onPointerMove={follow}
                data-featured={featured}
                className={cn(
                  "work-sheet-body tone-fixed relative grid cursor-pointer content-start border",
                  featured
                    ? "gap-8 border-t-[6px] p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:gap-10 lg:p-10"
                    : "gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-8 lg:p-8",
                  t.sheet,
                  t.line,
                  featured && "border-t-[#ff0045]",
                )}
              >
                {/* Featured: a black binder clip holds the folder (three.js; decorative, the sheet says "Featured") */}
                {featured && <FolderClip className="pointer-events-none absolute -top-[104px] right-12 z-20 hidden sm:block" />}
                {/* The folder tab (decorative: the number is also in the sheet) */}
                <span
                  aria-hidden="true"
                  className={cn(
                    label,
                    "work-tab absolute bottom-full -mb-px flex h-10 items-center gap-2 border border-b-0 px-4 whitespace-nowrap",
                    t.sheet,
                    t.line,
                  )}
                >
                  <span className="size-2 shrink-0 bg-current" />
                  Work {pad2(i + 1)}
                </span>

                {/* Follows the mouse over the sheet (globals.css .work-cursor). [DRAFT COPY] */}
                <span
                  aria-hidden="true"
                  className={cn(label, "work-cursor flex items-center gap-2 rounded-full bg-brand-soft px-3 py-2 whitespace-nowrap text-black")}
                >
                  View case <span>↗</span>
                </span>

                <div className="grid content-start gap-6">
                  <div className={cn("flex items-baseline justify-between gap-4", label, t.muted)}>
                    <span className={cn("flex items-center gap-3", t.ink)}>
                      {pad3(i + 1)}
                      {/* said in words too, not only by the pink tab */}
                      {featured && (
                        <span className="inline-flex items-center gap-1.5 bg-[#ff0045] px-2 py-1 text-black">
                          <span aria-hidden="true" className="size-1.5 bg-current" />
                          Featured
                        </span>
                      )}
                    </span>
                    <span className="text-right">{p.tag}</span>
                  </div>
                  <h3
                    className={cn(
                      "font-display leading-[0.9] font-extrabold uppercase [font-stretch:75%]",
                      featured ? "text-4xl sm:text-5xl lg:text-6xl" : "text-3xl sm:text-4xl lg:text-5xl",
                    )}
                  >
                    {p.title}
                  </h3>
                  <Story project={p} short ink={t.ink} muted={t.muted} />
                  <button
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    type="button"
                    aria-haspopup="dialog"
                    onClick={(e) => {
                      e.stopPropagation();
                      show(i);
                    }}
                    className={cn(
                      label,
                      "inline-flex min-h-11 w-fit items-center gap-2 rounded-full border px-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4",
                      t.button,
                    )}
                  >
                    View case<span className="sr-only">: {p.title}</span>
                    <span aria-hidden="true">↗</span>
                  </button>
                </div>
                <WorkShot
                  project={p}
                  featured={p.weight === "featured"}
                  className={cn("work-item-shot w-full self-center", featured ? "aspect-[16/10]" : "aspect-[16/9]")}
                />
              </article>
            </li>
          );
        })}
      </ol>

      {/* Rendered at the page level: the section's rise effect (filter, scale) would otherwise
          trap this full-screen popover inside the section */}
      {open !== null &&
        createPortal(<CaseStudy project={PROJECTS[open]!} index={open} onClose={close} />, document.body)}
    </div>
  );
}
