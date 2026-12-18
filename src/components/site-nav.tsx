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

/** Arij's CV as a PDF (a copy of cv/Arij-Ben-Hammadi-CV.pdf, checked: no phone number, no age) */
export const CV_HREF = "/cv/arij-ben-hammadi-cv.pdf";

/** A small download arrow, after the CV link (decorative) */
function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M10 3v10M5.5 8.5 10 13l4.5-4.5M4 16.5h12" strokeLinecap="square" />
    </svg>
  );
}

/** The plain links in the bar: everything but Work (it opens its panel) and Let's talk (the button) */
const LINKS = NAV_ITEMS.filter((i) => i.href !== "#work" && i.href !== "#contact");

const pad = (v: number) => String(v).padStart(2, "0");

/** Visible keyboard focus: a ring in the bar's ink (black on pale glass, white on smoky glass). */
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nav-ink)]";
/** Bar items: 14px sans in the bar's soft ink (≥ 7:1 on either glass), full ink on hover; 44px targets. */
const item = cn(
  focusRing,
  "flex min-h-11 items-center rounded-md px-3 text-sm text-[var(--nav-ink-soft)] transition-colors hover:text-[var(--nav-ink)]",
);

type Panel = "work" | "menu";

/**
 * The header: one floating bar of white frosted glass, centred at the top (after brand.ai's menu,
 * with flabbergast.agency's glass): the page shows softly through it, with black ink that stays
 * ≥ 7:1 over any section, dark ones included. It slides up out of the way as you scroll down and comes back as soon as you scroll up,
 * open a panel or tab into it. Browsers without blur get a near-solid bar of the same colour.
 * Her mark on the left, then Work and the section links; on the right the light / dark toggle and
 * "Let's talk" as the pink button. Shown once the intro hands off to the hero.
 * Work (hover, click or Enter) grows the bar down into a panel of her five projects; Menu does the
 * same with every link on phones. Esc, a click outside or choosing a link closes it; Esc puts focus
 * back on the button that opened it.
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
  /** Tucked away while scrolling down */
  const [tucked, setTucked] = useState(false);
  const focusInside = useRef(false);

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

  // As the page scrolls: tuck it away going down, back going up
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 6) {
        setTucked(y > lastY && y > 160 && !focusInside.current);
        lastY = y;
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const hidden = tucked && !panel;

  return (
    <div
      inert={!visible}
      aria-hidden={!visible}
      className={cn(
        "nav-shell fixed inset-x-0 top-3 z-30 flex justify-center px-4 sm:top-4",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
      data-tucked={hidden}
      onFocus={() => {
        focusInside.current = true;
        setTucked(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusInside.current = false;
      }}
    >
      <div
        ref={bar}
        data-testid="nav-bar"
        onMouseLeave={() => {
          hoverOpened.current = false;
          if (panel === "work") close();
        }}
        className="nav-glass w-full max-w-[60rem] overflow-hidden rounded-[14px] text-[var(--nav-ink)]"
      >
        <div className="flex h-14 items-center gap-1 pr-2 pl-2 sm:pl-3">
          <Link href="/" aria-label="Arij Ben Hammadi, home" onClick={close} className={cn(focusRing, "flex min-h-11 items-center rounded-md px-2")}>
            <LogoMark className="h-6 w-auto fill-[var(--nav-ink)]" />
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
                  className={cn(item, panel === "work" && "text-[var(--nav-ink)]")}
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
              {/* The CV: downloads the PDF [DRAFT COPY] */}
              <li>
                <a href={CV_HREF} download onClick={close} aria-label="Download CV (PDF)" className={cn(item, "gap-1.5")}>
                  CV
                  <DownloadIcon className="size-4" />
                </a>
              </li>
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle className="text-[var(--nav-ink)] focus-visible:outline-[var(--nav-ink)]" />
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
                      "grid min-h-24 content-between gap-3 rounded-[10px] bg-[var(--nav-fill)] p-4 transition-colors hover:bg-[var(--nav-fill-hover)]",
                    )}
                  >
                    <span className="font-mono text-xs tracking-[0.18em] text-[var(--nav-ink-muted)]">{pad(i + 1)}</span>
                    <span className="grid gap-1">
                      <span className="text-sm font-medium">{p.title}</span>
                      <span className="text-xs text-[var(--nav-ink-muted)]">{p.tag}</span>
                    </span>
                  </a>
                ))}
                {/* [DRAFT COPY] */}
                <a
                  href="#work"
                  onClick={close}
                  className={cn(
                    focusRing,
                    "grid min-h-24 content-end rounded-[10px] bg-[var(--nav-fill)] p-4 text-sm font-medium transition-colors hover:bg-[var(--nav-fill-hover)]",
                  )}
                >
                  All work <span aria-hidden="true" className="text-[#ff0045]">→</span>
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
                          "flex min-h-12 items-center rounded-[10px] px-3 text-2xl font-medium hover:bg-[var(--nav-fill)]",
                        )}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                  {/* [DRAFT COPY] */}
                  <li>
                    <a
                      href={CV_HREF}
                      download
                      onClick={close}
                      aria-label="Download CV (PDF)"
                      className={cn(
                        focusRing,
                        "flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-2xl font-medium hover:bg-[var(--nav-fill)]",
                      )}
                    >
                      CV
                      <DownloadIcon className="size-6 text-[#ff0045]" />
                    </a>
                  </li>
                </ul>
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
