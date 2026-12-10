"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Placeholder hero, only so the intro's scroll handoff has something to hand off to.
 * The real hero gets its own design round.
 */
export function HeroPlaceholder() {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setShown(true), {
      threshold: 0.25,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className="relative z-20 flex min-h-svh items-end bg-black px-4 pb-24 sm:px-10">
      {/* [DRAFT COPY] */}
      <h2
        className={cn(
          "font-display text-6xl leading-[0.9] font-extrabold tracking-tight uppercase [font-stretch:75%] sm:text-8xl lg:text-9xl",
          "transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none",
          shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
        )}
      >
        Unpack the practice.
      </h2>
    </section>
  );
}
