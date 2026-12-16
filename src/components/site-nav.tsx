"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { LogoMark } from "./site-logo";
import { ThemeToggle } from "./theme/theme-toggle";
import { PROJECTS } from "./work/projects";

/** [DRAFT COPY] Labels in Arij's own voice. Anchors point at sections still to be built. */
export const NAV_ITEMS = [
  { label: "Work", href: "#work" },
  { label: "The path", href: "#path" },
  { label: "About me", href: "#about" },
  { label: "Approach", href: "#approach" },
  { label: "How I build", href: "#build" },
  { label: "Let's talk", href: "#contact" },
] as const;

/** The plain links in the bar: everything but Work (it opens its panel) and Let's talk (the button) */
const LINKS = NAV_ITEMS.filter((i) => i.href !== "#work" && i.href !== "#contact");

const pad = (v: number) => String(v).padStart(2, "0");

/** Visible keyboard focus: a white ring on the dark bar. */
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
/** Bar items: 14px sans, white at 80% on near-black (12:1), full white on hover; 44px targets. */
const item = cn(
  focusRing,
  "flex min-h-11 items-center rounded-md px-3 text-sm text-white/80 transition-colors hover:text-white",
);

type Panel = "work" | "menu";

/**
 * The header: one floating dark bar, centred at the top (after brand.ai's menu, in Arij's style).
 * Her mark on the left, then Work and the section links; on the right the light / dark toggle and
 * "Let's talk" as the pink button. Shown once the intro hands off to the hero.
 * Work (hover, click or Enter) grows the bar down into a panel of her five projects; Menu does the
 * same with every link on phones. Esc, a click outside or choosing a link closes it; Esc puts focus
 * back on the button that opened it. Same dark bar in both themes.
 * Reduced motion: the panel opens and closes without the slide.
 */
export function SiteNav({ visible }: { visible: boolean }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  /** What the panel shows: kept while it closes, so it doesn't empty mid-slide */
  const [shown, setShown] = useState<Panel>("work");
  const bar = useRef<HTMLDivElement>(null);
  const workButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  /** Work was just opened by the pointer arriving: the click that follows keeps it open */
  const hoverOpened = useRef(false);

  const open = (p: Panel) => {
    setShown(p);
    setPanel(p);
  };
  const toggle = (p: Panel) => (panel === p ? setPanel(null) : open(p));
  const close = () => setPanel(null);

  // Esc closes (and hands focus back); so does a click anywhere outside the bar
  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPanel(null);
      (panel === "work" ? workButton : menuButton).current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [panel]);

  return (
    <div
      inert={!visible}
      aria-hidden={!visible}
      className={cn(
        "fixed inset-x-0 top-3 z-30 flex justify-center px-4 transition-opacity duration-300 sm:top-4",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <div
        ref={bar}
        data-testid="nav-bar"
        onMouseLeave={() => {
          hoverOpened.current = false;
          if (panel === "work") close();
        }}
        className="w-full max-w-[60rem] overflow-hidden rounded-[14px] bg-[#111111] text-white shadow-[0_18px_40px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/10"
      >
        <div className="flex h-14 items-center gap-1 pr-2 pl-2 sm:pl-3">
          <Link href="/" aria-label="Arij Ben Hammadi, home" onClick={close} className={cn(focusRing, "flex min-h-11 items-center rounded-md px-2")}>
            <LogoMark className="h-6 w-auto fill-white" />
          </Link>

          <nav aria-label="Main" className="ml-3 hidden md:block">
            <ul className="flex items-center">
              <li>
                <button
                  ref={workButton}
                  type="button"
                  aria-expanded={panel === "work"}
                  aria-controls="nav-panel"
                  onClick={() => {
                    if (hoverOpened.current) {
                      hoverOpened.current = false;
                      open("work");
                    } else toggle("work");
                  }}
                  onMouseEnter={() => {
                    if (panel !== "work") hoverOpened.current = true;
                    open("work");
                  }}
                  className={cn(item, panel === "work" && "text-white")}
                >
                  Work
                </button>
              </li>
              {LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} onClick={close} className={item}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            {/* The one accent in the bar: pink with black text (5.3:1) */}
            <a
              href="#contact"
              onClick={close}
              className={cn(
                focusRing,
                "flex min-h-11 items-center rounded-[9px] bg-[#ff0045] px-4 text-sm font-medium text-black transition-transform hover:scale-[1.03] motion-reduce:transition-none",
              )}
            >
              Let&apos;s talk
            </a>
            <button
              ref={menuButton}
              type="button"
              aria-expanded={panel === "menu"}
              aria-controls="nav-panel"
              onClick={() => toggle("menu")}
              className={cn(item, "md:hidden")}
            >
              Menu
            </button>
          </div>
        </div>

        {/* The panel: the bar itself grows down (globals.css .nav-panel) */}
        <div id="nav-panel" data-open={!!panel} inert={!panel} className="nav-panel grid">
          <div className="min-h-0 overflow-hidden">
            {shown === "work" ? (
              <nav aria-label="Work" className="grid gap-2 p-2 pt-0 sm:grid-cols-3">
                {PROJECTS.map((p, i) => (
                  <a
                    key={p.title}
                    href={`#work-${i + 1}`}
                    onClick={close}
                    className={cn(
                      focusRing,
                      "grid min-h-24 content-between gap-3 rounded-[10px] bg-white/[0.06] p-4 transition-colors hover:bg-white/[0.12]",
                    )}
                  >
                    <span className="font-mono text-xs tracking-[0.18em] text-white/60">{pad(i + 1)}</span>
                    <span className="grid gap-1">
                      <span className="text-sm font-medium text-white">{p.title}</span>
                      <span className="text-xs text-white/60">{p.tag}</span>
                    </span>
                  </a>
                ))}
                {/* [DRAFT COPY] */}
                <a
                  href="#work"
                  onClick={close}
                  className={cn(
                    focusRing,
                    "grid min-h-24 content-end rounded-[10px] bg-white/[0.06] p-4 text-sm font-medium text-[#ff0045] transition-colors hover:bg-white/[0.12]",
                  )}
                >
                  All work →
                </a>
              </nav>
            ) : (
              <nav aria-label="Menu" className="p-2 pt-0 md:hidden">
                <ul className="grid">
                  {NAV_ITEMS.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        onClick={close}
                        className={cn(
                          focusRing,
                          "flex min-h-12 items-center rounded-[10px] px-3 text-2xl font-medium text-white hover:bg-white/[0.08]",
                        )}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
