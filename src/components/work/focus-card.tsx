"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";

/**
 * An <article> that comes into focus as it scrolls into view: blur → focus, once.
 * - Server render / no JS: no data-focus, so it's simply sharp (never stuck blurred).
 * - Reduced motion: "in" straight away.
 * - Otherwise: "out" until it's 15% visible, then "in" for good.
 * Styles live in globals.css ([data-focus]).
 */
export function FocusCard(props: ComponentProps<"article">) {
  const ref = useRef<HTMLElement>(null);
  const [focus, setFocus] = useState<"in" | "out" | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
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
  }, []);

  return <article ref={ref} data-focus={focus} {...props} />;
}
