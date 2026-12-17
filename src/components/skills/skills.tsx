"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { rng } from "@/lib/rng";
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
  AREAS,
  type Area,
  TOOL_GROUPS,
  type GroupTool,
  type LogoKey,
  type Tool,
} from "./skills-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pad = (v: number) => String(v).padStart(2, "0");

// ── Wheel maths (pure, tested) ────────────────────────────────────────────────

/** 0..1 progress of the pinned run, from its top (px, viewport-relative). */
export function wheelProgress(
  top: number,
  height: number,
  viewport: number,
): number {
  const run = height - viewport;
  return run <= 0 ? 0 : clamp(-top / run, 0, 1);
}

/** Rests on each card for a moment, then glides to the next (x in card units). */
export function settle(x: number): number {
  const i = Math.floor(x);
  const f = clamp((x - i - 0.18) / 0.64, 0, 1);
  return i + f * f * (3 - 2 * f);
}

/** Card size for the viewport: smaller on phones. */
export function cardSize(vw: number, vh: number): number {
  return vw < 760
    ? Math.min(vw * 0.42, vh * 0.26)
    : clamp(Math.min(vw * 0.15, vh * 0.28), 140, 260);
}

/**
 * Where card k sits when the wheel shows `disp` (a fractional card index): on a large circle
 * below the screen, upright and sharp at the centre, tilting away and out of focus to the sides.
 */
export function cardPose(
  k: number,
  disp: number,
  vw: number,
  vh: number,
  minTop = 0,
) {
  const S = cardSize(vw, vh);
  const H = S * 1.25;
  const gap = S * 1.3;
  const R = Math.max(S * 4.2, vw * 0.75);
  // The centre card sits about 3/4 down the screen, but never over the area text above it
  const centreY = Math.max(vh * (vw < 760 ? 0.76 : 0.72), minTop + 16 + H / 2);
  const cy = centreY + R;
  const th = ((k - disp) * gap) / R;
  const px = vw / 2 + Math.sin(th) * R;
  const py = cy - Math.cos(th) * R;
  const off = Math.min(1, Math.abs(k - disp));
  return {
    w: S,
    h: H,
    x: px - S / 2,
    y: py - H / 2,
    rotate: (th * 180) / Math.PI,
    scale: 1 + (1 - off) * 0.1,
    blur: off * 2,
    opacity: 1 - off * 0.45,
    z: 100 - Math.round(Math.abs(k - disp) * 10),
    visible: Math.abs(px - vw / 2) < vw / 2 + S * 1.2 && Math.abs(th) < 1.4,
  };
}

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
    <div className="grid gap-8 border-t border-white/10 px-4 py-20 sm:px-10 sm:py-24">
      <div className="grid gap-3">
        <p className={cn(label, "text-muted-foreground")}>Prompt to prototype</p>
        <h3 className="scroll-focus font-display text-4xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-5xl">
          Daily toolkit
        </h3>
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
                  <h4
                    ref={heading}
                    tabIndex={-1}
                    className="font-display text-4xl leading-none font-extrabold uppercase outline-none [font-stretch:75%]"
                  >
                    {current.label}
                  </h4>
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
 * A card face: the area's skills drawn as a small network of neurons (decorative), one neuron per
 * skill: a cell body with a few branching dendrites, joined to the next by a curved axon. Inside the
 * same dotted ring and faint grid as before.
 */
function Constellation({ area, seed }: { area: Area; seed: number }) {
  const cells = useMemo(() => {
    const r = rng(seed * 97 + 5);
    const start = r() * Math.PI * 2;
    const n = area.skills.length;
    // spread round the ring, never on top of each other
    return area.skills.map((_, k) => {
      const at = start + (k / n) * Math.PI * 2 + (r() - 0.5) * 0.5;
      const dist = 17 + r() * 9;
      const x = 50 + Math.cos(at) * dist;
      const y = 50 + Math.sin(at) * dist;
      const turn = r() * Math.PI * 2;
      const arms = 4 + Math.round(r());
      return {
        x,
        y,
        s: 2.4 + r() * 1.2,
        dendrites: Array.from({ length: arms }, (_, k) => {
          const a = turn + (k / arms) * Math.PI * 2 + (r() - 0.5) * 0.6;
          const len = 8 + r() * 5;
          const ex = x + Math.cos(a) * len;
          const ey = y + Math.sin(a) * len;
          const fa = a + (r() < 0.5 ? -0.7 : 0.7);
          const mx = x + Math.cos(a) * len * 0.6;
          const my = y + Math.sin(a) * len * 0.6;
          return `M${x.toFixed(1)} ${y.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)} M${mx.toFixed(1)} ${my.toFixed(1)} l${(Math.cos(fa) * 4).toFixed(1)} ${(Math.sin(fa) * 4).toFixed(1)}`;
        }),
      };
    });
  }, [area, seed]);
  // axons: from each neuron to the next, gently curved
  const axons = cells.slice(1).map((q, k) => {
    const p = cells[k]!;
    const cx = (p.x + q.x) / 2 + (q.y - p.y) * 0.18;
    const cy = (p.y + q.y) / 2 - (q.x - p.x) * 0.18;
    return `M${p.x.toFixed(1)} ${p.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  });
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full">
      <path
        d="M0 25H100M0 50H100M0 75H100M25 0V100M50 0V100M75 0V100"
        className="wcard-grid"
      />
      <circle cx="50" cy="50" r="38" className="wcard-ring" />
      {axons.map((d) => (
        <path key={d} d={d} className="wcard-line" />
      ))}
      {cells.map((c, i) => (
        <g key={i} className="wcard-neuron">
          {c.dendrites.map((d) => (
            <path key={d} d={d} className="wcard-dendrite" />
          ))}
          <circle cx={c.x} cy={c.y} r={c.s} className="wcard-star" />
        </g>
      ))}
    </svg>
  );
}

/** The plain list: no JS yet, or reduced motion. Every area, all sharp. */
function StaticList() {
  return (
    <div className="py-24 sm:py-32">
      <Heading />
      <ul
        aria-label="Capabilities"
        className="mt-12 grid gap-4 px-4 sm:px-10 md:grid-cols-2 lg:grid-cols-3"
      >
        {AREAS.map((area, i) => (
          <li
            key={area.title}
            className="flex flex-col gap-6 border border-white/10 bg-white/[0.03] p-6 sm:p-8"
          >
            <div className="grid gap-4">
              <span
                aria-hidden="true"
                className={cn(label, "text-muted-foreground")}
              >
                {pad(i + 1)}
              </span>
              <h3 className="font-display text-4xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-5xl">
                {area.title}
              </h3>
            </div>
            <AreaDetails area={area} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Heading() {
  return (
    <div className="grid gap-3 px-4 sm:px-10">
      <p className={cn(label, "text-muted-foreground")}>What I bring</p>
      <h2
        id="skills-heading"
        className="scroll-focus font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
      >
        Skills
      </h2>
    </div>
  );
}

function AreaDetails({
  area,
  centred = false,
}: {
  area: Area;
  centred?: boolean;
}) {
  return (
    <div className={cn("grid gap-5", centred && "justify-items-center")}>
      <ul
        aria-label={`${area.title} skills`}
        className={cn("flex flex-wrap gap-2", centred && "justify-center")}
      >
        {area.skills.map((s) => (
          <li
            key={s}
            className="border border-white/20 bg-black/40 px-3 py-2 text-sm text-foreground backdrop-blur-sm sm:text-base"
          >
            {s}
          </li>
        ))}
      </ul>
      {/* [DRAFT COPY] */}
      <p
        className={cn(
          "max-w-[60ch] leading-relaxed text-muted-foreground",
          centred && "text-center [@media(max-height:640px)]:hidden",
        )}
      >
        {area.proof}
      </p>
    </div>
  );
}

/** static: no JS yet, or reduced motion. wheel: the turning card wheel. */
type Mode = "static" | "wheel";

const STEP_VH = 55; // scroll distance per card

/**
 * Skills, on black. A wheel of five cards on a large arc (pinned while you scroll): the card in
 * the centre is upright, sharp and lit in the accent; the ones around it tilt away out of focus
 * (blur to focus). Turn it by scrolling, dragging sideways, the ← → buttons or the arrow keys on
 * the cards. The active area's name, skills and proof sit above, announced politely.
 */
export function Skills() {
  const [mode, setMode] = useState<Mode>("static");
  const [active, setActive] = useState(0);
  const run = useRef<HTMLDivElement>(null);
  const wheel = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef<{
    x: number;
    y0: number;
    moved: boolean;
    id: number;
  } | null>(null);
  const n = AREAS.length;

  useEffect(() => {
    if (!window.matchMedia) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () => setMode(reduced.matches ? "static" : "wheel");
    decide();
    reduced.addEventListener?.("change", decide);
    return () => reduced.removeEventListener?.("change", decide);
  }, []);

  /** Page scroll position where card k is centred */
  const yFor = useCallback(
    (k: number) => {
      const el = run.current;
      if (!el) return window.scrollY;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const travel = el.offsetHeight - window.innerHeight;
      return top + (travel * clamp(k, 0, n - 1)) / (n - 1);
    },
    [n],
  );

  const goTo = useCallback(
    (k: number) => {
      const next = clamp(k, 0, n - 1);
      setActive(next);
      window.scrollTo({ top: yFor(next), behavior: "smooth" });
    },
    [n, yFor],
  );

  // Every frame while near the screen: place the cards from the scroll position
  useEffect(() => {
    if (mode !== "wheel") return;
    let disp = 0;
    let cur = 0;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const el = run.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      if (box.top > vh * 1.2 || box.bottom < -vh * 0.2) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const raw = wheelProgress(box.top, el.offsetHeight, vh) * (n - 1);
      const target = drag.current ? raw : settle(raw);
      disp += (target - disp) * (1 - Math.exp(-dt * 9));
      if (Math.abs(target - disp) < 1e-4) disp = target;
      const near = Math.round(raw);
      if (near !== cur) {
        cur = near;
        setActive(near);
      }
      const minTop = panel.current
        ? panel.current.getBoundingClientRect().bottom
        : 0;
      cards.current.forEach((card, k) => {
        if (!card) return;
        const p = cardPose(k, disp, vw, vh, minTop);
        // Off the arc: faded out but still in the tab order and accessibility tree
        card.style.pointerEvents = p.visible ? "" : "none";
        card.style.width = `${p.w.toFixed(1)}px`;
        card.style.height = `${p.h.toFixed(1)}px`;
        card.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rotate.toFixed(2)}deg) scale(${p.scale.toFixed(3)})`;
        card.style.filter =
          p.blur > 0.05 ? `blur(${p.blur.toFixed(2)}px)` : "none";
        card.style.opacity = p.visible ? p.opacity.toFixed(3) : "0";
        card.style.zIndex = String(p.z);
      });
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode, n]);

  // Drag the wheel sideways: it scrolls the page under the hood, so the wheel, the scrollbar
  // and the panel never disagree.
  useEffect(() => {
    if (mode !== "wheel") return;
    const el = wheel.current;
    if (!el) return;
    const stepPx = () => {
      const r = run.current;
      return r
        ? (r.offsetHeight - window.innerHeight) / (n - 1)
        : window.innerHeight;
    };
    const gapPx = () => cardSize(window.innerWidth, window.innerHeight) * 1.3;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag.current = {
        x: e.clientX,
        y0: window.scrollY,
        moved: false,
        id: e.pointerId,
      };
    };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) < 6) return;
      if (!d.moved) {
        d.moved = true;
        el.setPointerCapture?.(e.pointerId);
      }
      window.scrollTo(0, d.y0 - (dx / gapPx()) * stepPx());
    };
    const up = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      if (!d.moved) return;
      const r = run.current;
      if (r)
        goTo(
          Math.round(
            wheelProgress(
              r.getBoundingClientRect().top,
              r.offsetHeight,
              window.innerHeight,
            ) *
              (n - 1),
          ),
        );
      // the drag ends on a card: don't let it count as a click
      const stop = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      el.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(
        () => el.removeEventListener("click", stop, { capture: true }),
        0,
      );
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [mode, n, goTo]);

  // Arrow keys on the cards (tabs): move selection and focus together
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, k: number) => {
    const next =
      e.key === "ArrowRight"
        ? k + 1
        : e.key === "ArrowLeft"
          ? k - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    const c = clamp(next, 0, n - 1);
    goTo(c);
    cards.current[c]?.focus({ preventScroll: true });
  };

  const area = AREAS[active];

  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      data-mode={mode}
      className="tone-dark relative z-20 scroll-mt-20 bg-black text-foreground"
    >
      {mode === "static" ? (
        <StaticList />
      ) : (
        <div
          ref={run}
          data-testid="skills-run"
          style={{ height: `${100 + (n - 1) * STEP_VH + 30}vh` }}
        >
          <div className="relative sticky top-0 h-svh overflow-hidden">
            {/* Giant faint title behind the wheel */}
            <p
              data-testid="skills-ghost"
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-[44%] -translate-y-1/2 text-center font-display text-[22vw] leading-none font-extrabold text-white/[0.035] uppercase select-none [font-stretch:75%]"
            >
              Skills
            </p>

            <div className="relative pt-24 sm:pt-28">
              <Heading />
            </div>

            {/* Index and arrows */}
            <div className="absolute top-24 right-4 z-[120] grid justify-items-end gap-3 sm:top-28 sm:right-10">
              <p
                data-testid="skills-index"
                aria-hidden="true"
                className="font-display text-5xl leading-none font-extrabold tabular-nums [font-stretch:75%] sm:text-7xl"
              >
                {pad(active + 1)}
                <span className="ml-2 align-top font-mono text-xs font-medium tracking-[0.2em] text-muted-foreground">
                  / {pad(n)}
                </span>
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Previous area"
                  disabled={active === 0}
                  onClick={() => goTo(active - 1)}
                  className="grid size-11 place-items-center rounded-full border border-white/25 transition-colors hover:bg-white hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  aria-label="Next area"
                  disabled={active === n - 1}
                  onClick={() => goTo(active + 1)}
                  className="grid size-11 place-items-center rounded-full border border-white/25 transition-colors hover:bg-white hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>

            {/* The active area: comes into focus each time the wheel lands */}
            <div
              role="tabpanel"
              id="skills-panel"
              aria-labelledby={`skills-tab-${active}`}
              aria-live="polite"
              ref={panel}
              // In the flow under the heading, so nothing overlaps on short screens
              className="relative z-[110] mt-[4vh] px-4 sm:px-10"
            >
              <div
                key={active}
                className="wheel-panel-in mx-auto grid max-w-3xl justify-items-center gap-5 text-center"
              >
                <h3 className="font-display text-[clamp(2.25rem,6vw,5rem)] leading-[0.9] font-extrabold uppercase [font-stretch:75%]">
                  {area.title}
                </h3>
                <AreaDetails area={area} centred />
              </div>
            </div>

            {/* The wheel: cards placed on the arc every frame */}
            <div
              ref={wheel}
              role="tablist"
              aria-label="Capabilities"
              className="absolute inset-0 z-[100] cursor-grab touch-pan-y select-none active:cursor-grabbing"
            >
              {AREAS.map((a, k) => (
                <button
                  key={a.title}
                  ref={(el) => {
                    cards.current[k] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`skills-tab-${k}`}
                  // Starts with the visible "No. 0x" (WCAG 2.5.3), then the area
                  aria-label={`No. ${pad(k + 1)} · ${a.title}`}
                  aria-selected={k === active}
                  aria-controls="skills-panel"
                  tabIndex={k === active ? 0 : -1}
                  data-active={k === active}
                  onClick={() => goTo(k)}
                  onKeyDown={(e) => onTabKey(e, k)}
                  className="wcard absolute top-0 left-0 flex flex-col gap-2 border border-white/15 bg-white/[0.05] p-2 text-left shadow-[0_30px_50px_-24px_rgb(0_0_0/0.9)] backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  style={{ opacity: 0 }}
                >
                  <span className="min-h-0 flex-1 overflow-hidden bg-black/70">
                    <Constellation area={a} seed={k + 1} />
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex items-center justify-between gap-2 px-1 pb-1 font-mono text-xs tracking-[0.12em] uppercase"
                  >
                    {/* Only shown on the card in focus: faint text on blurred cards would fail contrast */}
                    <b className="font-medium whitespace-nowrap text-white opacity-0 transition-opacity [[data-active=true]_&]:opacity-100">
                      No. {pad(k + 1)}
                    </b>
                    <span className="size-2 shrink-0 bg-brand opacity-0 transition-opacity [[data-active=true]_&]:opacity-100" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <Toolkit />
    </section>
  );
}
