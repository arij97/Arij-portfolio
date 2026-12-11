"use client";

import { useState, type CSSProperties } from "react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme/theme-toggle";

/** [DRAFT COPY] Labels in Arij's own voice. Anchors point at sections still to be built. */
export const NAV_ITEMS = [
  { label: "Work", href: "#work" },
  { label: "The path", href: "#path" },
  { label: "About me", href: "#about" },
  { label: "Approach", href: "#approach" },
  { label: "How I build", href: "#build" },
  { label: "Let's talk", href: "#contact" },
] as const;

const blurIn = (i: number) =>
  ({ "--intro-delay": `${0.08 + i * 0.06}s`, "--intro-duration": "0.6s" }) as CSSProperties;

/** Nav text: 13px mono, a little tracking. Big enough to read; still quiet next to the content. */
const label = "font-mono text-[13px] font-medium tracking-[0.12em] uppercase";
/** Visible keyboard focus: a white ring, not just a color change. */
const focusRing =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/**
 * Top-right navigation. Shown with the logo once the intro hands off to the hero.
 * Desktop (md+): inline links. Phones: a "Menu" button opening a full-screen menu.
 */
export function SiteNav({ visible }: { visible: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div
      inert={!visible}
      className={cn(
        "site-header-item fixed top-3 right-4 z-30 flex items-center gap-1 mix-blend-difference transition-opacity duration-300 sm:top-4 sm:right-8",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex items-center gap-2 lg:gap-4">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              {/* Full-strength white: with mix-blend-difference it reads white on dark sections
                  and black on light ones, so contrast holds everywhere (grey didn't). */}
              <a
                href={item.href}
                tabIndex={visible ? undefined : -1}
                className={cn(
                  label,
                  focusRing,
                  "group relative flex min-h-11 items-center px-2 text-white",
                )}
              >
                {item.label}
                {/* Accent dot on hover */}
                <span
                  aria-hidden
                  className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-brand opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Light / dark: after the links on desktop, beside "Menu" on phones */}
      <ThemeToggle />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          tabIndex={visible ? undefined : -1}
          className={cn(label, focusRing, "flex min-h-11 items-center px-2 text-white md:hidden")}
        >
          Menu
        </DialogTrigger>
        <DialogContent
          showCloseButton={false}
          className="tone-dark top-0 left-0 flex h-svh max-w-none translate-x-0 translate-y-0 flex-col rounded-none bg-black p-0 ring-0 sm:max-w-none"
        >
          <div className="flex items-center justify-between px-4 pt-4 sm:px-6">
            <DialogTitle className={cn(label, "text-muted-foreground")}>Menu</DialogTitle>
            <DialogClose className={cn(label, focusRing, "flex min-h-11 items-center px-2 text-foreground")}>Close</DialogClose>
          </div>
          <nav aria-label="Menu" className="flex flex-1 flex-col justify-center px-4 sm:px-6">
            <ul className="flex flex-col gap-5">
              {NAV_ITEMS.map((item, i) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(focusRing, "group flex items-baseline")}
                  >
                    <span
                      className="intro-blur font-display text-5xl leading-none font-extrabold tracking-tight uppercase transition-colors [font-stretch:75%] group-hover:text-brand"
                      style={blurIn(i)}
                    >
                      {item.label}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </DialogContent>
      </Dialog>
    </div>
  );
}
