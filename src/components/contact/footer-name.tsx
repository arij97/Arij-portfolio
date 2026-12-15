"use client";

import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";

const NAME = "Arij Ben Hammadi";

/**
 * The footer's big name: its letters rise one by one from behind a mask, from a soft blur into
 * focus, when you reach the bottom of the page. Pointing at a letter lifts it and turns it red.
 * Read once as the name; reduced motion: simply sharp (globals.css .footer-letter).
 * Arij (the sitting avatar, decorative) sits on top of the name, settling in after the letters.
 */
export function FooterName() {
  const ref = useRef<HTMLParagraphElement>(null);
  const reveal = useComesIntoFocus(ref);
  let n = 0;
  return (
    <p
      ref={ref}
      data-reveal={reveal}
      className="footer-name relative pt-[1.45em] font-display text-[11.5vw] leading-[0.85] font-extrabold whitespace-nowrap uppercase [font-stretch:75%]"
    >
      <span aria-hidden="true" className="footer-sitter">
        <Image src="/work/arij-sitting.png" alt="" width={618} height={900} className="h-full w-auto" />
      </span>
      <span className="sr-only">{NAME}</span>
      <span aria-hidden="true">
        {NAME.split(" ").map((word, w) => (
          <span key={w}>
            {w > 0 && " "}
            {word.split("").map((ch) => {
              const i = n++;
              return (
                <span key={i} className="footer-mask">
                  <span className="footer-letter" style={{ "--d": `${i * 45}ms` } as CSSProperties}>
                    {ch}
                  </span>
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </p>
  );
}
