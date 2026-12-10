"use client";

import { useRef, useState, type CSSProperties } from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { AVAILABILITY, BEHANCE, CLOSING, CV_URL, EMAIL, LINKEDIN } from "./contact-data";

const label = "font-mono text-[11px] tracking-[0.2em] uppercase";
/** Black on #f0251d is 5.0:1 (AA). Focus ring in black so it shows on the accent. */
const focusRing = "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        focusRing,
        "group/out inline-flex min-h-11 items-center gap-2 border-b-2 border-black/80 pb-1 text-lg font-medium sm:text-xl",
      )}
    >
      {children}
      <span aria-hidden="true" className="transition-transform group-hover/out:translate-x-0.5 group-hover/out:-translate-y-0.5">
        ↗
      </span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/**
 * Let's talk: the close. On the accent, it rises over Skills like a sheet as you scroll
 * (globals.css .sheet-rise) and the closing statement sharpens in word by word.
 * Email (with copy), LinkedIn, Behance; Download CV and availability appear once Arij provides them.
 */
export function Contact() {
  const head = useRef<HTMLDivElement>(null);
  const headFocus = useComesIntoFocus(head);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the mailto link still works
    }
  };

  return (
    // Light behind the sheet (About me's colour), so its rounded top edge shows while it rises
    <div className="relative z-20 bg-neutral-100">
      <section
        id="contact"
        aria-label="Let's talk"
        className="sheet-rise relative scroll-mt-20 bg-brand px-4 py-24 text-black sm:px-10 sm:py-32"
      >
        <div ref={head} data-focus={headFocus} className="grid gap-6">
          <div className="flex flex-wrap items-center gap-4">
            <p className={label}>Let’s talk</p>
            {AVAILABILITY && (
              <p className={cn(label, "flex items-center gap-2 border border-black/40 px-3 py-1.5")}>
                <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-black motion-reduce:animate-none" />
                {AVAILABILITY}
              </p>
            )}
          </div>
          {/* [DRAFT COPY] */}
          <h2 className="max-w-[14ch] font-display text-[clamp(3rem,9vw,8.5rem)] leading-[0.88] font-extrabold uppercase [font-stretch:75%]">
            <span className="sr-only">{CLOSING}</span>
            <span aria-hidden="true">
              {CLOSING.split(" ").map((word, i) => (
                <span key={i} className="focus-word inline-block" style={{ "--i": i } as CSSProperties}>
                  {word}&nbsp;
                </span>
              ))}
            </span>
          </h2>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="grid gap-3">
            <p className={label}>Email</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <a
                href={`mailto:${EMAIL}`}
                className={cn(focusRing, "min-h-11 text-xl font-medium [overflow-wrap:anywhere] underline-offset-4 hover:underline sm:text-3xl")}
              >
                {EMAIL}
              </a>
              <button
                type="button"
                aria-label="Copy email address"
                onClick={copy}
                className={cn(
                  focusRing,
                  label,
                  "inline-flex min-h-11 items-center gap-2 border border-black px-3 transition-colors hover:bg-black hover:text-brand",
                )}
              >
                <span aria-hidden="true">{copied ? "Copied" : "Copy"}</span>
              </button>
              {/* Announced once when copied */}
              <span role="status" className="sr-only">
                {copied ? "Copied" : ""}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-4 lg:justify-end">
            <ExternalLink href={LINKEDIN}>LinkedIn</ExternalLink>
            <ExternalLink href={BEHANCE}>Behance</ExternalLink>
            {CV_URL && (
              <a
                href={CV_URL}
                download
                className={cn(
                  focusRing,
                  "inline-flex min-h-11 items-center gap-2 bg-black px-5 text-lg font-medium text-brand",
                )}
              >
                Download CV <span aria-hidden="true">↓</span>
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
