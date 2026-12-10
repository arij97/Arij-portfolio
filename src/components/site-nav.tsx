"use client";

import { useState, type CSSProperties } from "react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** [DRAFT COPY] Labels in Arij's own voice. Anchors point at sections still to be built. */
export const NAV_ITEMS = [
  { index: "01", label: "Work", href: "#work" },
  { index: "02", label: "The path", href: "#path" },
  { index: "03", label: "About me", href: "#about" },
  { index: "04", label: "Approach", href: "#approach" },
  { index: "05", label: "How I build", href: "#build" },
  { index: "06", label: "Let's talk", href: "#contact" },
] as const;

const blurIn = (i: number) =>
  ({ "--intro-delay": `${0.08 + i * 0.06}s`, "--intro-duration": "0.6s" }) as CSSProperties;

const label = "font-mono text-[11px] tracking-[0.2em] uppercase";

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
        "fixed top-4 right-4 z-30 transition-opacity duration-300 sm:right-6",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex items-center gap-7">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                aria-label={item.label}
                tabIndex={visible ? undefined : -1}
                className={cn(
                  label,
                  "group relative flex items-baseline gap-2 py-2 text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground",
                )}
              >
                <span aria-hidden className="text-foreground/30">{item.index}</span>
                <span aria-hidden>{item.label}</span>
                {/* Accent dot on hover */}
                <span
                  aria-hidden
                  className="absolute -bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-brand opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          tabIndex={visible ? undefined : -1}
          className={cn(label, "py-2 text-foreground md:hidden")}
        >
          Menu
        </DialogTrigger>
        <DialogContent
          showCloseButton={false}
          className="top-0 left-0 flex h-svh max-w-none translate-x-0 translate-y-0 flex-col rounded-none bg-black p-0 ring-0 sm:max-w-none"
        >
          <div className="flex items-center justify-between px-4 pt-4 sm:px-6">
            <DialogTitle className={cn(label, "font-normal text-muted-foreground")}>Menu</DialogTitle>
            <DialogClose className={cn(label, "py-2 text-foreground")}>Close</DialogClose>
          </div>
          <nav aria-label="Menu" className="flex flex-1 flex-col justify-center px-4 sm:px-6">
            <ul className="flex flex-col gap-5">
              {NAV_ITEMS.map((item, i) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-label={item.label}
                    onClick={() => setOpen(false)}
                    className="group flex items-baseline gap-4"
                  >
                    <span aria-hidden className={cn(label, "intro-blur w-6 text-foreground/40")} style={blurIn(i)}>
                      {item.index}
                    </span>
                    <span
                      aria-hidden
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
