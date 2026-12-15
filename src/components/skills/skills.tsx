"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import {
  siClaude,
  siCursor,
  siFigma,
  siHtml5,
  siMiro,
  siReact,
  siSketch,
  type SimpleIcon,
} from "simple-icons";
import {
  AI_TOOLS,
  TOOL_GROUPS,
  type GroupTool,
  type LogoKey,
  type Tool,
} from "./skills-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";

/** Monochrome brand logos from Simple Icons (CC0) */
const LOGOS: Record<LogoKey, SimpleIcon> = {
  figma: siFigma,
  sketch: siSketch,
  react: siReact,
  html5: siHtml5,
  miro: siMiro,
  claude: siClaude,
  cursor: siCursor,
};

/** A tool's mark: its logo, or its initials when Simple Icons has none. Decorative. */
function Mark({ tool }: { tool: GroupTool }) {
  const icon = tool.logo ? LOGOS[tool.logo] : undefined;
  return icon ? (
    <svg data-mark="logo" aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-current">
      <path d={icon.path} />
    </svg>
  ) : (
    <span
      data-mark="initials"
      aria-hidden="true"
      className="flex size-6 shrink-0 items-center justify-center border border-current font-mono text-[10px] tracking-wider"
    >
      {tool.initials}
    </span>
  );
}

type BoxKey = "ai" | "design" | "build" | "collaborate";
type Box = {
  key: BoxKey;
  /** Number on the open card (AI tools first) */
  n: number;
  label: string;
  /** Flat colour and text colour (fixed in both themes: .tone-fixed) */
  tone: string;
  /** Where it sits in the yard from sm up (bottom-anchored), and a slight tilt on some */
  place: string;
};

/** The yard: AI tools is the biggest box, in the centre; Collaborate sits loosely on Design. */
const BOXES: readonly Box[] = [
  {
    key: "design",
    n: 2,
    label: "Design",
    tone: "bg-[#15151a] text-white",
    place: "sm:absolute sm:bottom-0 sm:left-[3%] sm:h-40 sm:w-[25%] sm:-rotate-1",
  },
  {
    key: "collaborate",
    n: 4,
    label: "Collaborate",
    tone: "bg-[#2e2e34] text-white",
    place: "sm:absolute sm:bottom-40 sm:left-[6%] sm:h-28 sm:w-[19%] sm:rotate-2",
  },
  {
    key: "ai",
    n: 1,
    label: "AI tools",
    tone: "bg-[#4b0489] text-white", // violet, white text 12.5:1
    place: "sm:absolute sm:bottom-0 sm:left-[31%] sm:h-60 sm:w-[38%]",
  },
  {
    key: "build",
    n: 3,
    label: "Build",
    tone: "bg-[#d6d4ce] text-black",
    place: "sm:absolute sm:bottom-0 sm:right-[3%] sm:h-36 sm:w-[25%] sm:rotate-1",
  },
];

const toolsIn = (key: BoxKey): readonly (Tool | GroupTool)[] =>
  key === "ai" ? AI_TOOLS : TOOL_GROUPS.find((g) => g.label.toLowerCase() === key)!.tools;

/**
 * Daily toolkit as a yard of boxes: AI tools (the big red one), Design, Build and Collaborate,
 * stacked loosely under a thin crane rail. Open a box (click, tap, Enter or Space): the red
 * square on the rail slides over to it, the cable drops, the box lifts, and a card opens with its
 * tools. Close with Close, Escape or by opening another box; focus goes to the card heading on
 * open and back to the box on close. Each "Open +" pill bounces once when the yard first comes
 * into view. Reduced motion: every step is instant. Phones: a simple grid, the card below it.
 */
function Toolkit() {
  const yard = useRef<HTMLDivElement>(null);
  const focus = useComesIntoFocus(yard);
  const heading = useRef<HTMLHeadingElement>(null);
  const boxes = useRef<Partial<Record<BoxKey, HTMLButtonElement | null>>>({});
  const [open, setOpen] = useState<BoxKey | null>(null);
  const [crane, setCrane] = useState<{ x: number; drop: number } | null>(null);

  // The trolley rides to the open box; the cable drops to its top
  useEffect(() => {
    const stage = yard.current;
    const box = open ? boxes.current[open] : null;
    if (!stage || !box) {
      setCrane(null);
      return;
    }
    const a = stage.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    setCrane({ x: b.left - a.left + b.width / 2, drop: Math.max(0, b.top - a.top) });
  }, [open]);

  // Focus: into the card when it opens
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open]);

  const close = useCallback(() => {
    if (!open) return;
    const back = boxes.current[open];
    setOpen(null);
    back?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const current = BOXES.find((b) => b.key === open);

  return (
    <div className="grid gap-8 px-4 py-20 sm:px-10 sm:py-24">
      <div className="grid gap-3">
        <p className={cn(label, "text-muted-foreground")}>Prompt to prototype</p>
        <h2 id="toolkit-heading" className="scroll-focus font-display text-4xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-5xl">
          Daily toolkit
        </h2>
        {/* [DRAFT COPY] */}
        <p className="mt-1 flex items-center gap-2 font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
          <span aria-hidden="true" className="size-2 bg-brand" />
          Open a box to see what&apos;s inside. Close it with Close or Esc.
        </p>
      </div>

      <div ref={yard} data-seen={focus} data-open={open ?? undefined} className="toolkit-yard relative sm:h-[30rem]">
        {/* Crane: a thin rail, a red trolley and its cable (decorative) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 hidden h-px bg-white/25 sm:block" />
        <span
          aria-hidden="true"
          className="yard-trolley pointer-events-none absolute -top-1.5 hidden size-3 -translate-x-1/2 bg-brand sm:block"
          style={{ left: crane ? crane.x : "50%" }}
        />
        <span
          aria-hidden="true"
          className="yard-cable pointer-events-none absolute top-0 hidden w-px -translate-x-1/2 bg-brand sm:block"
          style={{ left: crane ? crane.x : "50%", height: crane ? crane.drop : 0 }}
        />

        {/* A huge, very faint word behind the boxes (decorative) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 hidden text-center font-display text-[14vw] leading-none font-extrabold text-white/[0.04] uppercase [font-stretch:75%] select-none sm:block"
        >
          Unpack
        </span>

        <div className="grid grid-cols-2 gap-3 sm:contents">
          {BOXES.map((b, i) => (
            <button
              key={b.key}
              ref={(el) => {
                boxes.current[b.key] = el;
              }}
              type="button"
              aria-label={`Open ${b.label}`}
              aria-expanded={open === b.key}
              aria-controls="toolkit-card"
              data-open={open === b.key}
              onClick={() => (open === b.key ? close() : setOpen(b.key))}
              className={cn(
                "tone-fixed yard-box group/box relative flex min-h-11 flex-col justify-between p-4 text-left sm:p-5",
                "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand",
                b.key === "ai" ? "col-span-2 min-h-36" : "min-h-28",
                // From sm the yard sets each box's size
                b.tone,
                b.place,
              )}
            >
              <span className="font-display text-2xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] min-[420px]:text-3xl lg:text-4xl">
                {b.label}
              </span>
              <span className="font-mono text-xs tracking-[0.12em] uppercase opacity-90">
                {toolsIn(b.key).length} tools
              </span>
              <span
                aria-hidden="true"
                style={{ "--i": i } as CSSProperties}
                className="yard-pill absolute right-3 bottom-3 bg-white px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.12em] text-black uppercase transition-colors group-hover/box:bg-brand-soft group-focus-visible/box:bg-brand-soft"
              >
                {open === b.key ? "Open" : "Open +"}
              </span>
            </button>
          ))}
        </div>

        {/* The open box's card. Phones: below the grid; from sm: hanging under the rail */}
        <div
          id="toolkit-card"
          className={cn(
            "yard-card mt-4 border border-white/20 bg-neutral-950 p-5 sm:absolute sm:top-8 sm:left-1/2 sm:z-10 sm:mt-0 sm:w-[min(42rem,92%)] sm:-translate-x-1/2 sm:p-7",
            !current && "hidden",
          )}
        >
          {current && (
            <div className="grid gap-5">
              <div className="flex items-start justify-between gap-4">
                <div className="grid gap-2">
                  <p className={cn(label, "text-muted-foreground")}>
                    {String(current.n).padStart(2, "0")} / {current.label}
                  </p>
                  <h3
                    ref={heading}
                    tabIndex={-1}
                    className="font-display text-4xl leading-none font-extrabold uppercase outline-none [font-stretch:75%]"
                  >
                    {current.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={close}
                  className={cn(
                    label,
                    "flex min-h-11 items-center gap-2 px-2 text-foreground hover:underline",
                    "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                  )}
                >
                  <span aria-hidden="true" className="size-2 bg-brand" />
                  Close
                </button>
              </div>
              {current.key === "ai" ? (
                <ul aria-label="AI tools" className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {AI_TOOLS.map((t) => (
                    <li key={t.name} className="flex items-start gap-3 border-t border-white/10 pt-3 text-foreground">
                      <Mark tool={t} />
                      <span className="grid gap-0.5">
                        <span data-name className="font-medium">
                          {t.name}
                        </span>
                        <span className="text-sm text-muted-foreground">{t.use}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul aria-label={`${current.label} tools`} className="flex flex-wrap gap-2">
                  {toolsIn(current.key).map((t) => (
                    <li
                      key={t.name}
                      className="flex min-h-11 items-center gap-3 border border-white/20 px-3 py-2 text-foreground"
                    >
                      <Mark tool={t} />
                      <span data-name>{t.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * How I build: the daily toolkit, on black (the five capability cards now live in the hero).
 */
export function Skills() {
  return (
    <section
      id="skills"
      aria-labelledby="toolkit-heading"
      className="tone-dark relative z-20 scroll-mt-20 bg-black text-foreground"
    >
      <Toolkit />
    </section>
  );
}
