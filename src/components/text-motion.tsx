"use client";

// Text animations shared by Let's talk and the footer. Every one is visual only: screen readers
// hear the plain text once (an sr-only copy), and with reduced motion the text simply shows.

import { useEffect, useRef, useState, type CSSProperties } from "react";

const reducedMotion = () =>
  typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

/**
 * Words that slide up from behind a mask, one after another, once the nearest [data-reveal="in"]
 * ancestor says so (globals.css .mask-word). The last word is marked (data-last) so a section can
 * frame it.
 */
export function MaskWords({ text, step = 70 }: { text: string; step?: number }) {
  const words = text.split(" ");
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i} className="mask-word" data-last={i === words.length - 1 ? "" : undefined}>
            <span className="mask-inner" style={{ "--d": `${i * step}ms` } as CSSProperties}>
              {w}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·—";

/**
 * A short label that decodes into place: its letters scramble briefly and settle, left to right,
 * when `run` turns true. Read as the plain word.
 */
export function Decode({ text, run, duration = 650 }: { text: string; run: boolean; duration?: number }) {
  const [shown, setShown] = useState(text);
  const done = useRef(false);

  useEffect(() => {
    if (!run || done.current || reducedMotion()) return;
    done.current = true;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const settled = Math.floor(t * text.length);
      setShown(
        text
          .split("")
          .map((ch, i) =>
            i < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          )
          .join(""),
      );
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, text, duration]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
    </>
  );
}

/**
 * Text that types itself out once when `run` turns true, then a caret blinks twice and goes.
 * Without JS, before it runs, and with reduced motion it's shown in full. The visible copy is
 * decorative (data-typed); put the real text in the parent's accessible name.
 */
export function TypeOnce({ text, run, speed = 45 }: { text: string; run: boolean; speed?: number }) {
  const [count, setCount] = useState(text.length);
  const [typing, setTyping] = useState(false);
  const done = useRef(false);

  // Hide it until it's time to type (only when the motion will actually play)
  useEffect(() => {
    if (reducedMotion() || done.current) return;
    // After mount, so without JS it shows in full
    setCount(0);
  }, []);

  useEffect(() => {
    if (!run || done.current || reducedMotion()) return;
    done.current = true;
    setTyping(true);
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) {
        window.clearInterval(id);
        window.setTimeout(() => setTyping(false), 1300);
      }
    }, speed);
    return () => window.clearInterval(id);
  }, [run, text, speed]);

  return (
    <span data-typed="" aria-hidden="true">
      {text.slice(0, count)}
      {typing && <span className="type-caret" />}
    </span>
  );
}
