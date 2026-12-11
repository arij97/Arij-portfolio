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
  type Area,
  TOOL_GROUPS,
  type GroupTool,
  type LogoKey,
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

/** A card face: the area's skills drawn as a small constellation (decorative). */
function Constellation({ area, seed }: { area: Area; seed: number }) {
  const pts = useMemo(() => {
    const r = rng(seed * 97 + 5);
    return area.skills.map(() => ({
      x: 18 + r() * 64,
      y: 18 + r() * 64,
      s: 1.6 + r() * 1.8,
    }));
  }, [area, seed]);
  const dust = useMemo(() => {
    const r = rng(seed * 31 + 2);
    return Array.from({ length: 16 }, () => ({
      x: 6 + r() * 88,
      y: 6 + r() * 88,
      s: 0.3 + r() * 0.6,
    }));
  }, [seed]);
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full">
      <path
        d="M0 25H100M0 50H100M0 75H100M25 0V100M50 0V100M75 0V100"
        className="wcard-grid"
      />
      <circle cx="50" cy="50" r="38" className="wcard-ring" />
      {dust.map((d, i) => (
        <circle
          key={`d${i}`}
          cx={d.x}
          cy={d.y}
          r={d.s}
          className="wcard-dust"
        />
      ))}
      <polyline
        points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
        className="wcard-line"
      />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.s} className="wcard-star" />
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
        className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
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
