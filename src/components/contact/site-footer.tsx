"use client";

import { useState } from "react";
import { EMAIL, LINKEDIN } from "./contact-data";
import { FooterName } from "./footer-name";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const link =
  "inline-flex min-h-11 items-center text-neutral-300 underline-offset-4 hover:text-white hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/**
 * Site footer. The last blur to focus: the name fills the width and sharpens letter by letter, in a loop
 * (FooterName). "Pause name" in the bottom line stops it. Reduced motion: simply sharp, no button.
 */
export function SiteFooter() {
  const [paused, setPaused] = useState(false);
  return (
    <footer className="tone-dark relative z-20 overflow-hidden bg-black px-4 pt-20 pb-8 text-white sm:px-10">
      <FooterName paused={paused} />
      <div className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-white/15 pt-4">
        <p className={`${label} text-neutral-400`}>© 2026 Arij Ben Hammadi</p>
        <button type="button" onClick={() => setPaused(!paused)} className={`${label} ${link} gap-2 motion-reduce:hidden`}>
          <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
          {paused ? "Play name" : "Pause name"}
        </button>
        <nav aria-label="Footer" className={`${label} flex flex-wrap items-center gap-x-6`}>
          <a href={`mailto:${EMAIL}`} className={link}>
            Email
          </a>
          <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={link}>
            LinkedIn<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a href="#hero" className={link}>
            Back to top
          </a>
        </nav>
      </div>
    </footer>
  );
}
