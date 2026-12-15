"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { FocusHeading } from "@/components/focus-heading";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { ABOUT_HEADLINE, BIO, PORTRAIT, STAMP, STATS } from "./about-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";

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

function Stat({
  value,
  suffix,
  label: text,
  focus,
}: (typeof STATS)[number] & { focus: "in" | "out" | undefined }) {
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
      className="about-stamp absolute -top-10 -right-4 grid size-28 place-items-center rounded-full bg-brand-soft text-black sm:-right-8 sm:size-36"
    >
      <svg viewBox="0 0 100 100" className="about-stamp-text size-full">
        <defs>
          <path
            id="about-stamp-circle"
            d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0"
          />
        </defs>
        <text className="fill-black font-mono text-[9px] font-medium uppercase">
          {/* Fitted exactly once around the ring (circumference of r=37 ≈ 232) */}
          <textPath
            href="#about-stamp-circle"
            textLength="230"
            lengthAdjust="spacing"
          >
            {STAMP}
          </textPath>
        </text>
      </svg>
      <span className="absolute size-2.5 bg-black" />
    </div>
  );
}

/**
 * Portrait with a focus lens: the photo sits soft and black and white; inside a red square it's
 * sharp and in colour. The square drifts on its own and follows a mouse when there is one
 * (the hero's focus square, on the photo). Reduced motion: no lens, the photo simply sharp.
 */
function FocusPhoto() {
  const frame = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLSpanElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    if (reduced) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setOn(true);
    const el = frame.current;
    if (!el) return;
    let visible = true;
    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting))
        : null;
    io?.observe(el);
    const pos = { x: 0, y: 0 };
    let started = false;
    let raf = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible || !lens.current || !square.current) return;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const s = t / 1000;
      // Idle drift around the face and shoulders; a mouse takes over when it's on the photo
      const target = pointer.current ?? {
        x: w * (0.5 + 0.28 * Math.sin(s * 0.55)),
        y: h * (0.36 + 0.2 * Math.sin(s * 0.42)),
      };
      if (!started) {
        Object.assign(pos, target);
        started = true;
      }
      pos.x += (target.x - pos.x) * 0.12;
      pos.y += (target.y - pos.y) * 0.12;
      const half = square.current.offsetWidth / 2;
      square.current.style.transform = `translate3d(${pos.x - half}px, ${pos.y - half}px, 0)`;
      lens.current.style.clipPath = `inset(${pos.y - half}px ${w - pos.x - half}px ${h - pos.y - half}px ${pos.x - half}px)`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, []);

  const track = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    const r = frame.current?.getBoundingClientRect();
    if (r) pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div
      ref={frame}
      data-lens={on ? "on" : "off"}
      className="about-photo relative aspect-[1240/1610] overflow-hidden bg-neutral-300"
      onPointerMove={track}
      onPointerLeave={() => (pointer.current = null)}
    >
      {/* Base: soft black and white while the lens runs (globals.css [data-lens="on"]) */}
      <Image
        src={PORTRAIT.src}
        alt={PORTRAIT.alt}
        fill
        sizes="(min-width: 768px) 28rem, 100vw"
        className="about-photo-base object-cover"
      />
      {/* Sharp colour copy, clipped to the square (visual only) */}
      <div
        ref={lens}
        data-testid="about-photo-lens"
        data-on={on}
        aria-hidden="true"
        className={cn("absolute inset-0", on ? "block" : "hidden")}
        style={{ clipPath: "inset(100%)" }}
      >
        <Image
          src={PORTRAIT.src}
          alt=""
          fill
          sizes="(min-width: 768px) 28rem, 100vw"
          className="object-cover"
        />
      </div>
      <span
        ref={square}
        data-testid="about-photo-square"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 aspect-square w-[38%] border-2 border-brand",
          on ? "block" : "hidden",
        )}
      />
    </div>
  );
}

/** Headline letters (visual only), the accent word in red */
const HEADLINE_TEXT = `${ABOUT_HEADLINE.before} ${ABOUT_HEADLINE.accent}`;
const ACCENT_FROM = ABOUT_HEADLINE.before.length + 1;
const HEADLINE_WORDS = HEADLINE_TEXT.split(" ").map((text, i, all) => {
  const start = all.slice(0, i).reduce((n, w) => n + w.length + 1, 0);
  return { text, start, accent: start >= ACCENT_FROM };
});

/**
 * About me, directly above Let's talk. Light section (AA greys: neutral-600 and up).
 * Blur to focus: the headline writes in letter by letter (with the hero's focus square on hover),
 * a focus lens drifts over the portrait, bio lines sharpen as you read down (scroll-driven,
 * globals.css .about-line), the photo drifts in its frame, and the numbers count up.
 * Reduced motion: all simply sharp and still.
 */
export function About() {
  const photo = useRef<HTMLDivElement>(null);
  const photoFocus = useComesIntoFocus(photo);
  const head = useRef<HTMLDivElement>(null);
  const headFocus = useComesIntoFocus(head);
  const stats = useRef<HTMLUListElement>(null);
  const statsFocus = useComesIntoFocus(stats);

  return (
    <section
      id="about"
      aria-label="About me"
      className="tone-light relative z-20 scroll-mt-20 bg-neutral-100 px-4 py-24 text-neutral-950 sm:px-10 sm:py-32"
    >
      <div className="grid gap-16 md:grid-cols-2 md:gap-14 lg:gap-24">
        <div className="grid content-start gap-10">
          <div
            ref={head}
            data-focus={headFocus}
            className="rec-head grid gap-3"
          >
            <p className={cn(label, "text-neutral-600")}>About me</p>
            {/* [DRAFT COPY] */}
            <FocusHeading
              className="font-display text-[clamp(3rem,8vw,7rem)] leading-[0.88] font-extrabold text-neutral-950 uppercase [font-stretch:75%]"
              squareClassName="size-[clamp(2.5rem,7vw,5rem)]"
              testIdPrefix="about"
            >
              <span className="sr-only">{HEADLINE_TEXT}</span>
              <span aria-hidden="true">
                {/* Letters grouped by word, so a word never splits across lines */}
                {HEADLINE_WORDS.map((word, w) => (
                  <span key={w} className="inline-block whitespace-nowrap">
                    {[...word.text].map((ch, i) => (
                      <span
                        key={i}
                        className={cn("rec-letter inline-block", word.accent && "text-brand")}
                        style={{ "--i": word.start + i } as CSSProperties}
                      >
                        {ch}
                      </span>
                    ))}
                    {w < HEADLINE_WORDS.length - 1 ? "\u00a0" : ""}
                  </span>
                ))}
              </span>
            </FocusHeading>
          </div>
          <div
            ref={photo}
            data-focus={photoFocus}
            className="relative mt-6 max-w-md"
          >
            <FocusPhoto />
            <Stamp />
          </div>
        </div>

        <div className="grid content-start gap-6 md:pt-28">
          {BIO.map((p) => (
            <p
              key={p}
              className="about-line max-w-[52ch] text-lg leading-relaxed text-neutral-950 sm:text-xl"
            >
              <Rich text={p} />
            </p>
          ))}
          <ul
            ref={stats}
            aria-label="In numbers"
            className="mt-10 grid grid-cols-3 gap-4 sm:gap-8"
          >
            {STATS.map((s) => (
              <Stat key={s.label} {...s} focus={statsFocus} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
