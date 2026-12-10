"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import {
  siCss,
  siFigma,
  siHtml5,
  siMiro,
  siReact,
  siSketch,
  siStorybook,
  type SimpleIcon,
} from "simple-icons";
import {
  AI_TOOLS,
  AREAS,
  TOOL_GROUPS,
  type GroupTool,
  type LogoKey,
} from "./skills-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 0..1 progress of the pinned track, from the section's top (px, viewport-relative). */
export function trackProgress(
  sectionTop: number,
  sectionHeight: number,
  viewport: number,
): number {
  const run = sectionHeight - viewport;
  return run <= 0 ? 0 : clamp01(-sectionTop / run);
}

/** Which panel is in focus at progress p: the one nearest the middle. */
export const activeIndex = (p: number, n: number) =>
  Math.round(clamp01(p) * (n - 1));

/** Monochrome brand logos from Simple Icons (CC0), drawn in white */
const LOGOS: Record<LogoKey, SimpleIcon> = {
  figma: siFigma,
  sketch: siSketch,
  react: siReact,
  html5: siHtml5,
  css: siCss,
  storybook: siStorybook,
  miro: siMiro,
};

/** One tool chip: logo (or initials when there's no logo), then the name. The mark is decorative. */
function ToolChip({ tool, index }: { tool: GroupTool; index: number }) {
  const icon = tool.logo ? LOGOS[tool.logo] : undefined;
  return (
    <li
      style={{ "--i": index } as CSSProperties}
      className="toolkit-chip flex min-h-12 items-center gap-3 border border-white/15 bg-white/[0.06] px-4 py-2.5 text-base text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] backdrop-blur-xl"
    >
      {icon ? (
        <svg
          data-mark="logo"
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 shrink-0 fill-white"
        >
          <path d={icon.path} />
        </svg>
      ) : (
        <span
          data-mark="initials"
          aria-hidden="true"
          className="flex size-6 shrink-0 items-center justify-center border border-white/40 font-mono text-[10px] tracking-wider text-white"
        >
          {tool.initials}
        </span>
      )}
      <span data-name>{tool.name}</span>
    </li>
  );
}

/**
 * Daily toolkit: the tools, made obvious. AI tools lead as frosted-glass tiles (glassmorphism)
 * over a moving #f0251d glow, each saying what it's for; the rest follow as frosted chips with
 * their logos (or initials), grouped into Design, Build and Collaborate.
 * Blur to focus: the tiles sharpen in one after another once seen; hovering one lifts it and
 * brightens its edge. Reduced motion: still glow, tiles simply sharp.
 */
function Toolkit() {
  const tiles = useRef<HTMLUListElement>(null);
  const focus = useComesIntoFocus(tiles);
  const toolsWrap = useRef<HTMLDivElement>(null);
  const groupsFocus = useComesIntoFocus(toolsWrap);

  return (
    <div className="grid gap-8 border-t border-white/10 px-4 py-20 sm:px-10 sm:py-24">
      <div className="grid gap-3">
        <p className={cn(label, "text-muted-foreground")}>
          Prompt to prototype
        </p>
        <h3 className="font-display text-4xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-5xl">
          Daily toolkit
        </h3>
      </div>
      <div
        ref={toolsWrap}
        data-focus={groupsFocus}
        className="relative grid gap-10"
      >
        {/* Moving accent glow behind the glass (decorative) */}
        <div
          data-testid="toolkit-glow"
          aria-hidden="true"
          className="toolkit-glow pointer-events-none absolute -inset-x-4 -inset-y-10 overflow-hidden sm:-inset-x-10"
        />
        <ul
          ref={tiles}
          data-focus={focus}
          aria-label="AI tools"
          className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {AI_TOOLS.map((t, i) => (
            <li
              key={t.name}
              style={{ "--i": i } as CSSProperties}
              className={cn(
                "toolkit-tile group/tile relative grid min-h-40 content-between gap-6 overflow-hidden p-5 text-white sm:p-6",
                "border border-white/15 bg-white/[0.06] shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] backdrop-blur-xl",
              )}
            >
              {/* Accent marker: the site's square */}
              <span
                aria-hidden="true"
                className="absolute top-5 right-5 size-2.5 bg-brand sm:top-6 sm:right-6"
              />
              <h4 className="font-display text-3xl leading-none font-extrabold uppercase [font-stretch:75%] sm:text-4xl">
                {t.name}
              </h4>
              <p className="font-mono text-xs tracking-[0.12em] text-white/75 uppercase">
                {t.use}
              </p>
            </li>
          ))}
        </ul>
        {/* The rest, grouped so they scan like the capability areas */}
        <div className="relative grid gap-6">
          {TOOL_GROUPS.map((g) => (
            <div
              key={g.label}
              className="grid gap-3 md:grid-cols-[9rem_1fr] md:items-start md:gap-6"
            >
              <p className={cn(label, "text-white/70 md:pt-4")}>{g.label}</p>
              <ul
                aria-label={`${g.label} tools`}
                className="flex flex-wrap gap-2"
              >
                {g.tools.map((t, i) => (
                  <ToolChip key={t.name} tool={t} index={i} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Index of the panel whose centre is closest to `mid` (px along the row). */
export function nearestToCentre(
  centres: readonly number[],
  mid: number,
): number {
  let best = 0;
  centres.forEach((c, i) => {
    if (Math.abs(c - mid) < Math.abs(centres[best] - mid)) best = i;
  });
  return best;
}

/**
 * static — no JS yet, or reduced motion: a plain layout (grid on desktop, swipe row on phones), all sharp
 * track  — desktop with motion: the section pins and the panels slide sideways as you scroll down
 * swipe  — phones with motion: a row you swipe, each panel sharpening as it snaps to the centre
 */
type Mode = "static" | "track" | "swipe";

/**
 * Skills, organised by capability, on black. Blur to focus, sideways: only the panel in the
 * middle is sharp; the ones coming and going are blurred and dim (globals.css .skills-panel).
 */
export function Skills() {
  const sectionRef = useRef<HTMLElement>(null);
  const runRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [mode, setMode] = useState<Mode>("static");
  const [active, setActive] = useState(0);

  // Pick the mode, and switch if the window crosses the desktop breakpoint.
  useEffect(() => {
    if (!window.matchMedia) return;
    const wide = window.matchMedia("(min-width: 768px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () =>
      setMode(reduced.matches ? "static" : wide.matches ? "track" : "swipe");
    decide();
    wide.addEventListener?.("change", decide);
    reduced.addEventListener?.("change", decide);
    return () => {
      wide.removeEventListener?.("change", decide);
      reduced.removeEventListener?.("change", decide);
    };
  }, []);

  // Desktop: vertical scroll drives the sideways track.
  useEffect(() => {
    if (mode !== "track") return;
    const trackEl = trackRef.current;
    let frame = 0;
    const update = () => {
      frame = 0;
      const run = runRef.current;
      const track = trackRef.current;
      if (!run || !track) return;
      const p = trackProgress(
        run.getBoundingClientRect().top,
        run.offsetHeight,
        window.innerHeight,
      );
      const max = Math.max(0, track.scrollWidth - window.innerWidth);
      track.style.transform = `translate3d(${-p * max}px, 0, 0)`;
      progressRef.current?.style.setProperty("--p", String(p));
      setActive(activeIndex(p, AREAS.length));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (trackEl) trackEl.style.transform = "";
    };
  }, [mode]);

  // Phones: the panel nearest the centre of the swipe row is in focus.
  useEffect(() => {
    if (mode !== "swipe") return;
    const row = trackRef.current;
    if (!row) return;
    const update = () => {
      const mid = row.scrollLeft + row.clientWidth / 2;
      const centres = panelRefs.current.map((el) =>
        el ? el.offsetLeft + el.offsetWidth / 2 : Infinity,
      );
      setActive(nearestToCentre(centres, mid));
    };
    row.addEventListener("scroll", update, { passive: true });
    return () => row.removeEventListener("scroll", update);
  }, [mode]);

  const focusOn = mode === "track" || mode === "swipe";

  return (
    <section
      ref={sectionRef}
      id="skills"
      aria-labelledby="skills-heading"
      data-mode={mode}
      data-focus-on={focusOn ? "" : undefined}
      className="relative z-20 scroll-mt-20 bg-black text-foreground"
    >
      {/* Track mode: this run is tall enough that scrolling down slides all five panels past */}
      <div
        ref={runRef}
        data-testid="skills-run"
        style={
          mode === "track"
            ? { height: `${100 + (AREAS.length - 1) * 70}vh` }
            : undefined
        }
      >
        <div
          className={cn(
            mode === "track"
              ? "sticky top-0 flex h-svh flex-col justify-center gap-8 overflow-hidden pt-24 pb-8"
              : "py-24 sm:py-32",
          )}
        >
          <div className="flex flex-wrap items-end justify-between gap-6 px-4 sm:px-10">
            <div className="grid gap-3">
              <p className={cn(label, "text-muted-foreground")}>What I bring</p>
              <h2
                id="skills-heading"
                className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
              >
                Skills
              </h2>
            </div>
            {/* Where you are: 01 / 05 and a progress line with the focus square (decorative) */}
            {focusOn && (
              <div aria-hidden="true" className="flex items-center gap-4">
                <span
                  className={cn(label, "tabular-nums text-muted-foreground")}
                >
                  {String(active + 1).padStart(2, "0")} /{" "}
                  {String(AREAS.length).padStart(2, "0")}
                </span>
                <div
                  ref={progressRef}
                  data-testid="skills-progress"
                  className="skills-progress relative h-px w-32 bg-white/20 sm:w-48"
                  style={
                    {
                      "--p": mode === "swipe" ? active / (AREAS.length - 1) : 0,
                    } as CSSProperties
                  }
                >
                  <span className="absolute -top-[5px] size-[11px] border-[1.5px] border-brand bg-black" />
                </div>
              </div>
            )}
          </div>

          <ul
            ref={trackRef}
            aria-label="Capabilities"
          // When the row scrolls on its own (phones, no JS), it must be reachable by keyboard so the
          // arrow keys can scroll it (WCAG 2.1.1). The pinned desktop track scrolls with the page.
          tabIndex={mode === "track" ? undefined : 0}
            className={cn(
              "flex",
              mode === "track"
                ? "w-max gap-8 px-[15vw] will-change-transform"
                : // Phones: swipe row with snap, the next panel peeking in. Desktop static: a grid.
                  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:px-10 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3",
            )}
          >
            {AREAS.map((area, i) => (
              <li
                key={area.title}
                ref={(el) => {
                  panelRefs.current[i] = el;
                }}
                data-active={focusOn ? String(i === active) : undefined}
                className={cn(
                  "skills-panel flex shrink-0 flex-col gap-6 border border-white/10 bg-white/[0.03] p-6 sm:p-8",
                  mode === "track"
                    ? "max-h-full min-h-[min(50vh,28rem)] w-[70vw] justify-between"
                    : "w-[85%] snap-center md:w-auto",
                )}
              >
                <div className="grid gap-4">
                  <span
                    aria-hidden="true"
                    className={cn(label, "text-muted-foreground")}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3
                    className={cn(
                      "font-display leading-[0.9] font-extrabold uppercase [font-stretch:75%]",
                      mode === "track"
                        ? "text-[clamp(2.5rem,min(6vw,9vh),6.5rem)]"
                        : "text-4xl sm:text-5xl",
                    )}
                  >
                    {area.title}
                  </h3>
                </div>
                <div className="grid gap-6">
                  <ul
                    aria-label={`${area.title} skills`}
                    className="flex flex-wrap gap-2"
                  >
                    {area.skills.map((s) => (
                      <li
                        key={s}
                        className="border border-white/20 px-3 py-2 text-sm text-foreground sm:text-base"
                      >
                        {s}
                      </li>
                    ))}
                  </ul>
                  {/* [DRAFT COPY] */}
                  <p className="max-w-[60ch] leading-relaxed text-muted-foreground">
                    {area.proof}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Toolkit />
    </section>
  );
}
