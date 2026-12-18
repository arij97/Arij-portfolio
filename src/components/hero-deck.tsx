import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** [DRAFT COPY] The five cards, in page order: each one jumps to its section */
export const DECK = [
  { title: "Work", href: "#work", tone: "dark", lit: [0, 1, 4, 5, 10, 11, 14, 15] },
  { title: "What people say", href: "#recommendations", tone: "pink", lit: [1, 2, 4, 7, 8, 11, 13, 14] },
  { title: "Approach", href: "#approach", tone: "light", lit: [0, 3, 5, 6, 9, 10, 12, 15] },
  { title: "About me", href: "#about", tone: "dark", lit: [2, 3, 6, 7, 8, 9, 12, 13] },
  { title: "Let’s talk", href: "#contact", tone: "pink", lit: [0, 2, 5, 7, 8, 10, 13, 15] },
] as const;

type Tone = (typeof DECK)[number]["tone"];

/** Card colours. Pink stays pink; black and white swap with the theme like the rest of the hero. */
const TONES: Record<Tone, { card: string; square: string }> = {
  dark: { card: "bg-black text-white border-white/20", square: "#ff0045" },
  pink: { card: "tone-fixed bg-[#ff0045] text-black border-black/15", square: "#0a0a0a" },
  light: { card: "bg-white text-black border-black", square: "#ff0045" },
};

const pad = (v: number) => String(v).padStart(2, "0");

/** Where card k of n sits in the fan: how far from the middle, its tilt and how far it drops */
export function fanPose(k: number, n: number) {
  const off = k - (n - 1) / 2;
  return { off, rotate: off * 7, drop: Math.abs(off) * Math.abs(off) * 14 + Math.abs(off) * 8 };
}

/**
 * The hero's deck (after muhammadsaadiqbal.com, in Arij's style): five sharp cards fanned in an arc
 * along the bottom of the hero, cut off by its edge, one per part of the page. Each is a real link
 * to its section; hovering or focusing one lifts it and turns it straight. Each card carries a 4 × 4
 * grid of squares, a different few lit on each (the squares of the headline tiles). The Code agent deals the cards in (hero-agents.tsx: data-build-part "deck").
 */
export function HeroDeck() {
  return (
    <div className="relative mt-10 w-screen max-w-[100vw] sm:mt-16">
      <nav aria-label="Explore the page" data-build-part="deck">
        {/* cut off along the bottom, like a hand of cards rising from the hero's edge */}
        <ul className="hero-deck relative mx-auto h-[calc(var(--card-w)*0.95+2.5rem)] overflow-hidden">
          {DECK.map((c, k) => {
            const p = fanPose(k, DECK.length);
            const tone = TONES[c.tone];
            return (
              <li
                key={c.href}
                data-deck-card=""
                className="absolute top-10 left-1/2 w-[var(--card-w)]"
                style={
                  {
                    transform: `translateX(-50%) translateX(calc(var(--card-gap) * ${p.off})) translateY(${p.drop}px) rotate(${p.rotate}deg)`,
                    transformOrigin: "50% 120%",
                    "--r": `${p.rotate}deg`,
                    zIndex: 10 - Math.abs(Math.round(p.off * 2)),
                  } as CSSProperties
                }
              >
                <a
                  href={c.href}
                  className={cn(
                    "hero-card grid aspect-[3/4] content-start gap-[12%] border p-[9%] text-left",
                    "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff0045]",
                    tone.card,
                  )}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-[clamp(0.8rem,2.6vw,1.15rem)] leading-tight font-medium">{c.title}</span>
                    <span aria-hidden="true" className="font-mono text-[clamp(0.65rem,2vw,0.9rem)] tracking-[0.1em]">
                      {pad(k + 1)}
                    </span>
                  </span>
                  {/* a few squares lit in a 4 × 4 grid (decorative) */}
                  <svg aria-hidden="true" viewBox="0 0 40 40" className="w-[62%] justify-self-center">
                    {Array.from({ length: 16 }, (_, i) => (
                      <rect
                        key={i}
                        x={(i % 4) * 10 + 1.5}
                        y={Math.floor(i / 4) * 10 + 1.5}
                        width="7"
                        height="7"
                        fill={(c.lit as readonly number[]).includes(i) ? tone.square : "currentColor"}
                        opacity={(c.lit as readonly number[]).includes(i) ? 1 : 0.12}
                      />
                    ))}
                  </svg>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
