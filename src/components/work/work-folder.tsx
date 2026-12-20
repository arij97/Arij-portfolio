"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PROJECTS } from "./projects";
import { WorkList } from "./work-list";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad2 = (v: number) => String(v).padStart(2, "0");

type Phase = "closed" | "opening" | "open";

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * The work section starts closed: all the projects stacked as small sheets inside one folder, smaller than the sheets
 * below. Click it (or scroll on past it) and the folder opens: its sheets lift out and the full stack of project sheets
 * rises one by one, with the usual sheet animation (work-list.tsx). The folder is a real button ("Open the 5 selected
 * projects"), so keyboard and screen-reader users open it like any disclosure. With a mouse the cursor over it becomes a
 * round "Click here" bubble. Arriving on a project link (#work-3) opens it at once. Reduced motion: it just opens.
 */
export function WorkFolder({ startOpen = false }: { startOpen?: boolean }) {
  const [phase, setPhase] = useState<Phase>(startOpen ? "open" : "closed");
  const folder = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const projects = useRef<HTMLDivElement>(null);
  const byVisitor = useRef(false); // opened by a click/scroll (so focus follows), not by a link

  const open = useCallback(() => {
    byVisitor.current = true;
    setPhase((p) => (p === "closed" ? "opening" : p));
  }, []);

  // The sheets lift out, then the stack takes over
  useEffect(() => {
    if (phase !== "opening") return;
    const t = window.setTimeout(() => setPhase("open"), reducedMotion() ? 0 : 520);
    return () => window.clearTimeout(t);
  }, [phase]);

  // A link straight to a project (#work-3): its sheet has to be there
  useEffect(() => {
    if (/^#work-\d/.test(window.location.hash)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
      setPhase("open");
    }
  }, []);

  // Scrolling on past the folder opens it
  useEffect(() => {
    if (phase !== "closed") return;
    const onScroll = () => {
      const r = folder.current?.getBoundingClientRect();
      if (r && r.top < window.innerHeight * 0.12) open();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [phase, open]);

  // Once open by the visitor, keyboard focus goes to the projects
  useEffect(() => {
    if (phase === "open" && byVisitor.current) projects.current?.focus({ preventScroll: true });
  }, [phase]);

  /** The round "Click here" bubble follows the mouse (not touch, not pen) */
  const move = (e: React.PointerEvent<HTMLElement>) => {
    const b = bubble.current;
    if (!b || e.pointerType !== "mouse") return;
    b.style.translate = `${e.clientX - 48}px ${e.clientY - 48}px`;
    b.dataset.on = "true";
  };
  const leave = () => {
    if (bubble.current) bubble.current.dataset.on = "false";
  };

  if (phase === "open") {
    return (
      <div id="work-projects" ref={projects} tabIndex={-1} className="work-reveal outline-none">
        <WorkList />
      </div>
    );
  }

  const opening = phase === "opening";
  const STEP = 3.6; // rem between one sheet's top and the next
  const ease = "motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]";
  return (
    <>
      <button
        ref={folder}
        type="button"
        aria-expanded="false"
        aria-controls="work-projects"
        onClick={open}
        onPointerMove={move}
        onPointerLeave={leave}
        data-testid="work-folder"
        data-opening={opening || undefined}
        className={cn(
          "group tone-fixed relative mx-auto block h-[min(36rem,78svh)] w-full max-w-4xl text-left text-white focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-brand [@media(hover:hover)_and_(pointer:fine)]:cursor-none",
          "motion-safe:transition-[opacity,scale] motion-safe:duration-[600ms]",
          ease,
          opening && "scale-[0.97] opacity-0",
        )}
      >
        <span className="sr-only">
          Open the {PROJECTS.length} selected projects: {PROJECTS.map((p) => p.title).join(", ")}
        </span>

        {/* The folder's tab */}
        <span
          aria-hidden="true"
          className={cn(label, "absolute top-0 left-0 flex h-10 items-center gap-2 bg-neutral-900 px-5 whitespace-nowrap text-white")}
        >
          <span className="size-2 bg-brand" />
          Selected work
        </span>

        {/* The back of the folder, with all the project sheets inside it (cut off by its edges) */}
        <span aria-hidden="true" className="absolute inset-x-0 top-10 bottom-0 overflow-hidden bg-neutral-900">
          {PROJECTS.map((p, i) => (
            <span
              key={p.title}
              className={cn(
                "absolute inset-x-6 flex h-[26rem] items-start gap-4 border border-black/20 bg-white px-5 pt-4 text-black sm:inset-x-10",
                "motion-safe:transition-[translate] motion-safe:duration-500",
                ease,
                "group-hover:-translate-y-2 group-focus-visible:-translate-y-2",
                i < 3 && "border-t-[6px] border-t-brand",
              )}
              style={{ top: `${1.25 + i * STEP}rem`, zIndex: i + 1, transitionDelay: `${(PROJECTS.length - i) * 35}ms` }}
            >
              <span className={cn(label, "shrink-0 pt-1 text-neutral-600")}>{pad2(i + 1)}</span>
              <span className="min-w-0 truncate font-display text-xl leading-none font-extrabold uppercase [font-stretch:75%] sm:text-2xl">
                {p.title}
              </span>
            </span>
          ))}
        </span>

        {/* The front of the folder: a pocket over the lower part of the sheets */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 z-10 grid h-[12.5rem] content-between border-t-[6px] border-t-brand bg-black p-6 sm:p-8"
        >
          <span className="font-display text-4xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-6xl">
            {PROJECTS.length} projects
          </span>
          {/* [DRAFT COPY] */}
          <span className={cn(label, "text-neutral-300")}>Click or scroll to open</span>
        </span>
      </button>

      {/* With a mouse, the cursor over the folder becomes this bubble (hidden otherwise) */}
      <span
        ref={bubble}
        aria-hidden="true"
        data-on="false"
        className={cn(
          label,
          "pointer-events-none fixed top-0 left-0 z-50 hidden size-24 scale-75 place-content-center rounded-full bg-brand text-center leading-tight text-black opacity-0",
          "transition-[opacity,scale] duration-200 data-[on=true]:scale-100 data-[on=true]:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:grid",
        )}
      >
        Click
        <br />
        here
      </span>
    </>
  );
}
