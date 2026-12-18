"use client";

import { useEffect, useRef, useState } from "react";

/** [DRAFT COPY] The three agents and what each says while it works, then when it's done */
export const AGENTS = [
  { id: "research", name: "Research agent", doing: "Typing the headline", done: "Headline set", tag: "bg-white text-black", arrow: "var(--color-white)", edge: "var(--color-black)" },
  { id: "design", name: "Design agent", doing: "Placing the copy", done: "Copy placed", tag: "bg-[#ff0045] text-black", arrow: "#ff0045", edge: "var(--color-black)" },
  { id: "code", name: "Code agent", doing: "Dealing the cards", done: "Cards dealt", tag: "border border-white bg-black text-white", arrow: "var(--color-black)", edge: "var(--color-white)" },
] as const;

/** s: when each part of the build happens (one run, about four seconds, then never again) */
export const BUILD = {
  line1: [0.5, 0.75],
  line2: [1.35, 0.75],
  copy: [1.75, 0.6],
  /** the cards, one after another (start, each card's flight; the next leaves DEAL_GAP later) */
  deal: [2.4, 0.55],
  /** the cursors leave */
  out: 4.0,
  end: 4.4,
} as const;

/** s between one card leaving the deck and the next */
const DEAL_GAP = 0.12;

type Phase = "static" | "wait" | "build" | "done";
type Box = { x: number; y: number; w: number; h: number };

const ms = (s: number) => Math.round(s * 1000);

/**
 * The hero, built in front of you by three AI agents (after multiplayer cursors in a design tool):
 * once the intro has handed over, a Research agent types the headline line by line, a Design agent
 * drags Arij's copy into place, and a Code agent deals the cards into their fan along the bottom. Each cursor carries a sharp name tag with what it's doing; when the hero is built they leave.
 * Plays once, in about four seconds, never again (so nothing keeps moving: WCAG 2.2.2), and any
 * click, key, scroll or touch finishes it at once. It only moves what the hero already shows: the
 * parts are marked data-build-part in hero.tsx, and screen readers get the hero's own text, never
 * the cursors (aria-hidden). Reduced motion, no JS, or arriving on a #link: the hero is simply there.
 */
export function HeroAgents() {
  const root = useRef<HTMLDivElement>(null);
  const cursors = useRef<(HTMLDivElement | null)[]>([]);
  const [phase, setPhase] = useState<Phase>("static");
  /** which agents have finished, for their tags */
  const [finished, setFinished] = useState<boolean[]>(AGENTS.map(() => false));

  // Decide on mount: build (hide the parts until the intro hands over), or leave the hero as it is
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    const canAnimate = typeof root.current?.animate === "function";
    setPhase(reduced || !canAnimate || window.location.hash ? "done" : "wait");
  }, []);

  // The hero's container knows the phase, so the CSS can hide the parts until they're built
  useEffect(() => {
    const host = root.current?.closest<HTMLElement>("[data-hero-build]");
    if (host) host.dataset.heroBuild = phase;
  }, [phase]);

  // Wait for the intro to hand over (it sets html[data-landed]), then build
  useEffect(() => {
    if (phase !== "wait") return;
    const html = document.documentElement;
    if (html.hasAttribute("data-landed")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the intro already handed over
      setPhase("build");
      return;
    }
    const watch = new MutationObserver(() => {
      if (html.hasAttribute("data-landed")) setPhase("build");
    });
    watch.observe(html, { attributes: true, attributeFilter: ["data-landed"] });
    return () => watch.disconnect();
  }, [phase]);

  // The build itself: Web Animations on the hero's own parts and on the three cursors
  useEffect(() => {
    if (phase !== "build") return;
    const host = root.current?.closest<HTMLElement>("[data-hero-build]");
    if (!host) return;
    const part = (name: string) => host.querySelector<HTMLElement>(`[data-build-part="${name}"]`);
    const origin = host.getBoundingClientRect();
    const box = (el: HTMLElement | null): Box => {
      const r = el?.getBoundingClientRect() ?? origin;
      return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
    };
    const runs: Animation[] = [];
    const play = (el: Element | null | undefined, frames: Keyframe[], start: number, length: number, easing = "cubic-bezier(0.2, 0.8, 0.2, 1)") => {
      if (!el) return;
      runs.push(el.animate(frames, { delay: ms(start), duration: ms(length), easing, fill: "both" }));
    };
    // where a cursor sits: kept far enough from the right edge that its name tag stays on screen
    const room = Math.max(0, window.innerWidth - origin.left - 190);
    const at = (b: Box, fx: number, fy: number) => `translate(${Math.min(b.x + b.w * fx, room).toFixed(1)}px, ${(b.y + b.h * fy).toFixed(1)}px)`;

    const line1 = part("line-1");
    const line2 = part("line-2");
    const copy = part("copy");
    const deck = part("deck");
    const cards = [...(deck?.querySelectorAll<HTMLElement>("[data-deck-card]") ?? [])];
    const [l1, l2, cp, dk] = [box(line1), box(line2), box(copy), box(cards[Math.floor(cards.length / 2)] ?? deck)];
    /** s: when the last card lands */
    const dealt = BUILD.deal[0] + (cards.length - 1) * DEAL_GAP + BUILD.deal[1];
    const typed = (el: HTMLElement | null) => Math.max(4, (el?.textContent ?? "").replace(/\s+/g, "").length + 2);

    // 1. Research types the headline, a line at a time (the clip follows its cursor)
    const reveal = [{ clipPath: "inset(-10% 100% -10% 0)" }, { clipPath: "inset(-10% 0% -10% 0)" }];
    play(line1, reveal, BUILD.line1[0], BUILD.line1[1], `steps(${typed(line1)}, end)`);
    play(line2, reveal, BUILD.line2[0], BUILD.line2[1], `steps(${typed(line2)}, end)`);
    const [research, design, code] = cursors.current;
    play(
      research,
      [
        { transform: `translate(${(l1.x - 120).toFixed(1)}px, -80px)`, opacity: 0, offset: 0 },
        { transform: at(l1, 0, 0.75), opacity: 1, offset: 0.12 },
        { transform: at(l1, 1, 0.75), opacity: 1, offset: 0.4 },
        { transform: at(l2, 0, 0.75), opacity: 1, offset: 0.48 },
        { transform: at(l2, 1, 0.75), opacity: 1, offset: 0.76 },
        { transform: at(l2, 1.05, 1.1), opacity: 1, offset: 1 },
      ],
      0,
      BUILD.line2[0] + BUILD.line2[1] + 0.5,
      "linear",
    );

    // 2. Design drags the copy up into place from below
    play(copy, [{ opacity: 0, transform: "translateY(48px)" }, { opacity: 1, transform: "none" }], BUILD.copy[0], BUILD.copy[1]);
    play(
      design,
      [
        { transform: `translate(${(cp.x - 160).toFixed(1)}px, ${(cp.y + cp.h + 140).toFixed(1)}px)`, opacity: 0, offset: 0 },
        { transform: `translate(${cp.x.toFixed(1)}px, ${(cp.y + 48).toFixed(1)}px)`, opacity: 1, offset: 0.55 },
        { transform: at(cp, 0, 0), opacity: 1, offset: 1 },
      ],
      BUILD.copy[0] - 0.7,
      0.7 + BUILD.copy[1],
    );

    // 3. Code deals the cards from below into their fan, one after another
    cards.forEach((card, k) => {
      play(
        card,
        [
          { transform: "translateX(-50%) translateY(140%) rotate(0deg)", opacity: 0 },
          { transform: card.style.transform, opacity: 1 },
        ],
        BUILD.deal[0] + k * DEAL_GAP,
        BUILD.deal[1],
      );
    });
    play(
      code,
      [
        { transform: `translate(${(dk.x + dk.w + 220).toFixed(1)}px, ${(dk.y + 160).toFixed(1)}px)`, opacity: 0, offset: 0 },
        { transform: at(dk, -1.4, 0.25), opacity: 1, offset: 0.3 },
        { transform: at(dk, 2.2, 0.25), opacity: 1, offset: 0.75 },
        { transform: at(dk, 0.6, 0.1), opacity: 1, offset: 1 },
      ],
      BUILD.deal[0] - 0.5,
      dealt - BUILD.deal[0] + 0.5,
      "linear",
    );

    // Each tag says it's done as its part lands
    const marks = [BUILD.line2[0] + BUILD.line2[1], BUILD.copy[0] + BUILD.copy[1], dealt].map((s, i) =>
      window.setTimeout(() => setFinished((f) => f.map((v, k) => v || k === i)), ms(s)),
    );

    // Then the cursors leave, and the build is over
    for (const c of cursors.current) {
      if (c) runs.push(c.animate([{ opacity: 1 }, { opacity: 0 }], { delay: ms(BUILD.out), duration: 400, fill: "forwards" }));
    }
    const finish = () => {
      for (const a of runs) a.finish();
      setFinished(AGENTS.map(() => true));
      setPhase("done");
    };
    const end = window.setTimeout(finish, ms(BUILD.end));
    const skip = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    skip.forEach((t) => window.addEventListener(t, finish, { passive: true }));
    return () => {
      window.clearTimeout(end);
      marks.forEach((m) => window.clearTimeout(m));
      skip.forEach((t) => window.removeEventListener(t, finish));
      // the finished hero keeps no inline animation styles: the parts read exactly as written
      for (const a of runs) a.cancel();
    };
  }, [phase]);

  return (
    <div ref={root} data-testid="hero-agents" aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
      {phase === "build" &&
        AGENTS.map((a, i) => (
          <div
            key={a.id}
            ref={(el) => {
              cursors.current[i] = el;
            }}
            data-agent={a.id}
            className="absolute top-0 left-0 opacity-0"
          >
            {/* the pointer: a sharp arrow, outlined so it reads in both themes */}
            <svg viewBox="0 0 16 20" className="block h-5 w-4 -translate-x-px -translate-y-px">
              <path d="M1 1 L1 16 L5 12 L8 19 L11 17.6 L8 11 L14 11 Z" fill={a.arrow} stroke={a.edge} strokeWidth="1.2" strokeLinejoin="miter" />
            </svg>
            {/* the name tag, square-cornered, with what it's doing right now */}
            <div className={`mt-0.5 ml-3 grid gap-0.5 px-2.5 py-1.5 text-left whitespace-nowrap ${a.tag}`}>
              <span className="font-mono text-[10px] font-medium tracking-[0.16em] uppercase">{a.name}</span>
              <span className="text-xs leading-none opacity-80">
                {finished[i] ? `${a.done} ✓` : `${a.doing}…`}
              </span>
            </div>
          </div>
        ))}
    </div>
  );
}
