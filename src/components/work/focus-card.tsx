"use client";

import { useEffect, useRef, useState, type ComponentProps, type RefObject } from "react";

/**
 * Blur → focus, once, as an element scrolls into view. Returns the value for `data-focus`.
 * - Server render / no JS: undefined, so it's simply sharp (never stuck blurred).
 * - Reduced motion: "in" straight away.
 * - Otherwise: "out" until it's 15% visible, then "in" for good.
 * Styles live in globals.css ([data-focus]).
 */
export function useComesIntoFocus(ref: RefObject<Element | null>): "in" | "out" | undefined {
  const [focus, setFocus] = useState<"in" | "out" | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced || !("IntersectionObserver" in window)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
      setFocus("in");
      return;
    }
    setFocus("out");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setFocus("in");
          io.unobserve(el);
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  return focus;
}

/** An <article> that comes into focus as it scrolls into view (see useComesIntoFocus). */
export function FocusCard(props: ComponentProps<"article">) {
  const ref = useRef<HTMLElement>(null);
  const focus = useComesIntoFocus(ref);
  return <article ref={ref} data-focus={focus} {...props} />;
}
