"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { ABOUT_HEADLINE, BIO, PORTRAIT, STAMP, STATS } from "./about-data";

const label = "font-mono text-[11px] tracking-[0.2em] uppercase";

/** "**bold**" in the copy becomes <strong> */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("**").map((part, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-neutral-950">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * Counts up from 0 once the numbers come into view. With no JS, or reduced motion, it's simply
 * the real value (never stuck at 0): it only animates after having been "out" of view.
 */
function useCountUp(target: number, focus: "in" | "out" | undefined) {
  const [n, setN] = useState(target);
  const wasOut = useRef(false);
  useEffect(() => {
    if (focus === "out") {
      wasOut.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset before counting up, after mount
      setN(0);
      return;
    }
    if (focus !== "in" || !wasOut.current) return;
    let frame = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1200);
      setN(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [focus, target]);
  return n;
}

function Stat({ value, suffix, label: text, focus }: (typeof STATS)[number] & { focus: "in" | "out" | undefined }) {
  const n = useCountUp(value, focus);
  return (
    <li className="grid gap-1 border-t border-black/15 pt-4">
      <span className="font-display text-5xl leading-none font-extrabold tabular-nums [font-stretch:75%] sm:text-6xl">
        {n}
        {suffix}
      </span>
      <span className={cn(label, "text-neutral-600")}>{text}</span>
    </li>
  );
}

/** Round stamp with text around it, slowly rotating (decorative). */
function Stamp() {
  return (
    <div
      data-testid="about-stamp"
      aria-hidden="true"
      className="about-stamp absolute -top-10 -right-4 grid size-28 place-items-center rounded-full bg-brand text-black sm:-right-8 sm:size-36"
    >
      <svg viewBox="0 0 100 100" className="about-stamp-text size-full">
        <defs>
          <path id="about-stamp-circle" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
        </defs>
        <text className="fill-black font-mono text-[9px] font-medium uppercase">
          {/* Fitted exactly once around the ring (circumference of r=37 ≈ 232) */}
          <textPath href="#about-stamp-circle" textLength="230" lengthAdjust="spacing">
            {STAMP}
          </textPath>
        </text>
      </svg>
      <span className="absolute size-2.5 bg-black" />
    </div>
  );
}

/**
 * About me, between Recommendations and Approach. Light section (AA greys: neutral-600 and up).
 * Blur to focus: the portrait sharpens in black and white as it scrolls into view and turns to
 * colour on hover; bio lines brighten as you read down (scroll-driven, globals.css .about-line);
 * the numbers count up. Reduced motion: all simply sharp and still.
 */
export function About() {
  const photo = useRef<HTMLDivElement>(null);
  const photoFocus = useComesIntoFocus(photo);
  const stats = useRef<HTMLUListElement>(null);
  const statsFocus = useComesIntoFocus(stats);

  return (
    <section
      id="about"
      aria-label="About me"
      className="relative z-20 scroll-mt-20 bg-neutral-100 px-4 py-24 text-neutral-950 sm:px-10 sm:py-32"
    >
      <div className="grid gap-16 md:grid-cols-2 md:gap-14 lg:gap-24">
        <div className="grid content-start gap-10">
          <div className="grid gap-3">
            <p className={cn(label, "text-neutral-600")}>About me</p>
            {/* [DRAFT COPY] */}
            <h2 className="font-display text-[clamp(3rem,8vw,7rem)] leading-[0.88] font-extrabold uppercase [font-stretch:75%]">
              {ABOUT_HEADLINE.before} <span className="text-brand">{ABOUT_HEADLINE.accent}</span>
            </h2>
          </div>
          <div ref={photo} data-focus={photoFocus} className="relative mt-6 max-w-md">
            <div className="about-photo group/photo relative aspect-[1240/1610] overflow-hidden bg-neutral-300">
              <Image
                src={PORTRAIT.src}
                alt={PORTRAIT.alt}
                fill
                sizes="(min-width: 768px) 28rem, 100vw"
                className="object-cover"
              />
            </div>
            <Stamp />
          </div>
        </div>

        <div className="grid content-start gap-6 md:pt-28">
          {BIO.map((p) => (
            <p key={p} className="about-line max-w-[52ch] text-lg leading-relaxed text-neutral-950 sm:text-xl">
              <Rich text={p} />
            </p>
          ))}
          <ul ref={stats} aria-label="In numbers" className="mt-10 grid grid-cols-3 gap-4 sm:gap-8">
            {STATS.map((s) => (
              <Stat key={s.label} {...s} focus={statsFocus} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
