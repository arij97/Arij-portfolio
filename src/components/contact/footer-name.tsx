"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { BEHANCE, EMAIL, LINKEDIN } from "./contact-data";
import { KineticName } from "./kinetic-name";

const NAME = "Arij Ben Hammadi";

const tile =
  "pointer-events-auto grid size-full place-items-center text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

/** The tiles that carry something, by cell (row by row: 8 wide, 6 on phones so each is a 44px+ target) */
const ICONS: { cell: number; node: ReactNode }[] = [
  {
    cell: 0,
    node: (
      // the focus square (decorative)
      <span aria-hidden="true" className="grid size-full place-items-center">
        <svg viewBox="0 0 40 40" className="size-[38%]">
          <rect x="9" y="9" width="22" height="22" fill="none" className="stroke-brand" strokeWidth="2.4" />
          <rect x="27.5" y="27.5" width="6" height="6" className="fill-brand" />
        </svg>
      </span>
    ),
  },
  {
    cell: 2,
    node: (
      <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)" className={tile}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[30%]" fill="currentColor">
          <path d="M4 9h3.6v11H4zM5.8 3.5a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2M9.8 9h3.4v1.5h.1c.5-.9 1.7-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.4v5.9h-3.6v-5.2c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8V20H9.8z" />
        </svg>
      </a>
    ),
  },
  {
    cell: 3,
    node: (
      <a href={BEHANCE} target="_blank" rel="noopener noreferrer" aria-label="Behance (opens in a new tab)" className={tile}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[30%]" fill="currentColor">
          <text x="12" y="17.2" textAnchor="middle" fontSize="15.5" fontWeight="700" fontFamily="var(--font-sans), system-ui, sans-serif" letterSpacing="-0.5">
            Bē
          </text>
        </svg>
      </a>
    ),
  },
  {
    cell: 5,
    node: (
      <a href={`mailto:${EMAIL}`} aria-label={`Email ${EMAIL}`} className={tile}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[30%]" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="3" y="5.5" width="18" height="13" />
          <path d="m3.5 6 8.5 7 8.5-7" />
        </svg>
      </a>
    ),
  },
];

/**
 * The footer's big name: "Arij Ben Hammadi", plain and solid, in the light, tight lettering of the
 * headlines, over a faint grid of sharp tiles, a few carrying a small icon (the focus square;
 * LinkedIn, Behance and email as real links). When it comes into view it plays a four-second
 * kinetic-type reel in three.js, once (kinetic-name.tsx), with Pause and Replay. Arij (the sitting
 * avatar) sits on the name. Reduced motion, or no WebGL: simply the name.
 */
export function FooterName() {
  const ref = useRef<HTMLParagraphElement>(null);
  const reveal = useComesIntoFocus(ref);

  return (
    <div className="footer-stage relative">
      {/* the faint grid of tiles behind the name; a few carry an icon */}
      <div className="footer-grid pointer-events-none absolute inset-0 grid grid-cols-6 content-start overflow-hidden sm:grid-cols-8">
        {Array.from({ length: 32 }, (_, c) => {
          const icon = ICONS.find((i) => i.cell === c);
          return (
            <span key={c} className="aspect-square border border-white/[0.07]">
              {icon?.node}
            </span>
          );
        })}
      </div>
      <p
        ref={ref}
        data-reveal={reveal}
        className="footer-name pointer-events-none relative pt-[1.45em] text-[12.5vw] leading-[0.9] font-light tracking-[-0.06em] whitespace-nowrap"
      >
        <span aria-hidden="true" className="footer-sitter">
          <Image src="/work/arij-sitting.webp" alt="" width={618} height={900} className="h-full w-auto" />
        </span>
        <KineticName text={NAME} />
      </p>
    </div>
  );
}
