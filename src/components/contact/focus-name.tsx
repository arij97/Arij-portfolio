"use client";

import Image from "next/image";
import { useEffect, useRef, type RefObject } from "react";
import { LOOP, REST, dotOpacity, dotTime, softness, square } from "./focus-name-math";

type Box = [left: number, top: number, width: number, height: number];

/** The pink dot of the last i, in em from that letter's corner */
const DOT = { x: 0.066, y: 0.095, size: 0.1 };
const GLIDE = ["left", "top", "width", "height"].map((p) => `${p} var(--dur-hover) var(--ease-focus)`).join(", ");
const SOFTEN = "filter var(--dur-hover) var(--ease-focus), opacity var(--dur-hover) var(--ease-focus)";

/** Arij drops onto the name; the letters under her give a little, then spring back */
function land(sitter: HTMLElement, letters: HTMLElement[]) {
  sitter.style.opacity = "1";
  sitter.animate(
    [
      { translate: "0 -0.7em", opacity: 0, filter: "blur(8px)", easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
      { translate: "0 0", opacity: 1, filter: "blur(0)", offset: 0.4, easing: "ease-out" },
      { translate: "0 0.05em", offset: 0.55, easing: "ease-in-out" },
      { translate: "0 -0.015em", offset: 0.78, easing: "ease-in-out" },
      { translate: "0 0" },
    ],
    1000,
  );
  const her = sitter.getBoundingClientRect();
  for (const l of letters) {
    const r = l.getBoundingClientRect();
    const away = (r.left + r.width / 2 - her.left - her.width / 2) / (her.width * 0.55);
    const weight = Math.exp(-away * away);
    if (weight < 0.05) continue;
    l.animate(
      [
        { translate: "0 0", easing: "ease-out" },
        { translate: `0 ${0.05 * weight}em`, offset: 0.25, easing: "ease-in-out" },
        { translate: `0 ${-0.015 * weight}em`, offset: 0.63, easing: "ease-in-out" },
        { translate: "0 0" },
      ],
      { duration: 600, delay: 400 },
    );
  }
}

/**
 * The footer's big name, from blur to focus, in a loop: it starts blurred, the pink focus square slides
 * along it and each letter sharpens as it passes, then the square becomes the dot of the last i. The first
 * time, Arij (the sitting avatar) drops onto the name; she stays. The name rests, softens, and starts again.
 * While it rests, the letter under the mouse stays sharp and the others soften. It runs only while in view,
 * and stops where it is while `paused`. The name is read once, as plain text. Reduced motion, or no
 * JavaScript: the sharp name, its pink dot and Arij, still. `stage` is the area that follows the mouse.
 */
export function FocusName({ text, paused, stage }: { text: string; paused: boolean; stage: RefObject<HTMLElement | null> }) {
  const root = useRef<HTMLParagraphElement>(null);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const el = root.current;
    const area = stage.current;
    if (!el || !area) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    if (reduced || !("IntersectionObserver" in window)) return; // simply the name
    const letters = [...el.querySelectorAll<HTMLElement>("[data-letter]")];
    const part = (name: string) => el.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
    const [sitter, dot, frame, fill, handle] = ["sitter", "dot", "frame", "fill", "handle"].map(part) as HTMLElement[];
    const n = letters.length;

    const em = () => parseFloat(getComputedStyle(el).fontSize);
    const letterBox = (i: number): Box => {
      const l = letters[i]!;
      const e = em();
      return [l.offsetLeft - 0.02 * e, 1.5 * e, l.offsetWidth + 0.02 * e, 0.95 * e];
    };
    const dotBox = (): Box => {
      const l = letters[n - 1]!;
      const e = em();
      return [l.offsetLeft + DOT.x * e, l.offsetTop + DOT.y * e, DOT.size * e, DOT.size * e];
    };
    const mix = (a: Box, b: Box, k: number) => a.map((v, i) => v + (b[i]! - v) * k) as Box;
    const place = ([left, top, width, height]: Box) =>
      Object.assign(frame!.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    const soften = (l: HTMLElement, s: number) => {
      l.style.filter = s > 0.004 ? `blur(${(0.1 * s).toFixed(4)}em)` : "none";
      l.style.opacity = String(1 - 0.25 * s);
    };
    const smooth = (on: boolean) => {
      frame!.style.transition = on ? GLIDE : "none";
      for (const l of letters) l.style.transition = on ? SOFTEN : "none";
    };

    const draw = (t: number) => {
      letters.forEach((l, i) => soften(l, softness(t, i)));
      dot!.style.opacity = String(dotOpacity(t, n));
      const s = square(t, n);
      frame!.style.opacity = String(s.opacity);
      if (!s.opacity) return;
      const i = Math.min(n - 2, Math.floor(s.at));
      place(s.toDot ? mix(letterBox(n - 1), dotBox(), s.toDot) : mix(letterBox(i), letterBox(i + 1), s.at - i));
      fill!.style.opacity = String(s.toDot);
      handle!.style.opacity = String(1 - s.toDot);
    };

    let t = 0;
    let last = 0;
    let raf = 0;
    let landed = false;
    let hovered = -1; // the letter under the mouse
    const resting = () => t >= dotTime(n) && t < REST;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!pausedRef.current && hovered < 0) {
        const wasResting = resting();
        t = (t + dt) % LOOP;
        if (!landed && t >= dotTime(n) - 0.3) {
          landed = true;
          land(sitter!, letters);
        }
        // while it rests nothing is redrawn, so the letters ease back after the mouse has left
        if (!resting() || !wasResting) {
          smooth(false);
          draw(t);
        }
      }
      raf = requestAnimationFrame(tick);
    };

    const leave = () => {
      if (hovered < 0) return;
      hovered = -1;
      for (const l of letters) soften(l, 0);
      place(dotBox());
      frame!.style.opacity = "0";
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !resting()) return;
      const i = letters.findIndex((l) => {
        const r = l.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      });
      if (i === hovered) return;
      if (i < 0) return leave();
      if (hovered < 0) {
        // the square comes out of the dot
        smooth(false);
        place(dotBox());
        fill!.style.opacity = "0";
        handle!.style.opacity = "1";
        void frame!.offsetWidth;
        smooth(true);
      }
      hovered = i;
      frame!.style.opacity = "1";
      place(letterBox(i));
      letters.forEach((l, k) => soften(l, k === i ? 0 : 0.3));
    };

    sitter!.style.opacity = "0";
    draw(0);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);
    const io = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        if (!entry?.isIntersecting) return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, [text, stage]);

  const chars = [...text];
  return (
    <p
      ref={root}
      className="footer-name pointer-events-none relative w-fit pt-[1.45em] text-[9.5cqw] leading-[0.9] font-light tracking-[-0.06em] whitespace-nowrap"
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {/* her legs rest on the tops of the letters */}
        <span data-part="sitter" className="absolute top-[0.27em] right-[7%] z-10 h-[1.45em]">
          <Image src="/work/arij-sitting.webp" alt="" width={618} height={900} className="h-full w-auto" />
        </span>
        {chars.map((c, i) =>
          c === " " ? (
            <span key={i} className="inline-block whitespace-pre">
              {c}
            </span>
          ) : (
            <span key={i} data-letter className="relative inline-block">
              {/* the last i is written without its dot: the pink one takes its place */}
              {i === chars.length - 1 ? "ı" : c}
              {i === chars.length - 1 && (
                <span
                  data-part="dot"
                  className="absolute bg-brand"
                  style={{ left: `${DOT.x}em`, top: `${DOT.y}em`, width: `${DOT.size}em`, height: `${DOT.size}em` }}
                />
              )}
            </span>
          ),
        )}
        <span data-part="frame" className="absolute border-2 border-brand opacity-0">
          <span data-part="fill" className="absolute inset-0 bg-brand opacity-0" />
          <span
            data-part="handle"
            className="absolute -right-[0.03em] -bottom-[0.03em] size-[max(6px,0.055em)] bg-brand"
          />
        </span>
      </span>
    </p>
  );
}
