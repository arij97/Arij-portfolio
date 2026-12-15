"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { AskAboutProject } from "./ask-about-project";
import { PROJECTS, type Project } from "./projects";
import { WorkShot } from "./work-shot";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");

type Pose = "walk" | "idle" | "bounce";

/** Blur → (Explore →) Focus: the problem in grey, the outcome in full ink. */
function Story({ project }: { project: Project }) {
  const rows: [string, string][] =
    project.weight === "featured"
      ? [
          ["Blur", project.blur],
          ["Explore", project.explore],
          ["Focus", project.focus],
        ]
      : [
          ["Blur", project.blur],
          ["Focus", project.focus],
        ];
  return (
    <dl className="grid gap-3 sm:grid-cols-[6rem_1fr] sm:gap-x-6">
      {rows.map(([term, text]) => {
        const tone = term === "Focus" ? "text-neutral-950" : "text-neutral-600";
        return (
          <div key={term} className="contents">
            <dt className={cn(label, tone, "sm:pt-1")}>{term}</dt>
            <dd className={cn("leading-relaxed", tone)}>{text}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** One project row: thumbnail, number, title (the button) and tag; its story opens in place. */
function Row({
  project,
  index,
  open,
  onToggle,
  onLook,
  onAsk,
}: {
  project: Project;
  index: number;
  open: boolean;
  onToggle: () => void;
  onLook: (on: boolean) => void;
  onAsk: (on: boolean) => void;
}) {
  const panelId = useId();
  const featured = project.weight === "featured";
  return (
    <li
      style={{ "--i": index } as CSSProperties}
      data-open={open || undefined}
      onPointerEnter={(e) => e.pointerType !== "touch" && onLook(true)}
      onPointerLeave={() => onLook(false)}
      className="work-row border-t border-black/15 last:border-b"
    >
      <article className="relative grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 py-5 sm:grid-cols-[9rem_1fr_auto] sm:gap-6 sm:py-6">
        <WorkShot project={project} featured={featured} top={index === 0} className="work-row-shot aspect-[4/3]" />
        <div className="grid gap-1.5">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span aria-hidden="true" className="font-display text-3xl leading-none font-extrabold text-brand [font-stretch:75%] sm:text-4xl">
              {pad(index + 1)}
            </span>
            <span className={cn(label, "basis-full text-neutral-600 sm:basis-auto")}>
              {featured ? "Featured · " : ""}
              {project.tag}
            </span>
          </p>
          <h3 className="font-display text-2xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-4xl">
            {/* The whole row opens it: the button is stretched over the row */}
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={onToggle}
              onFocus={() => onLook(true)}
              onBlur={() => onLook(false)}
              className="text-left uppercase after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-4 focus-visible:after:outline-brand"
            >
              {project.title}
            </button>
          </h3>
        </div>
        <span
          aria-hidden="true"
          className="work-row-plus grid size-11 place-items-center rounded-full border border-black/25 text-xl text-neutral-950"
        >
          +
        </span>
      </article>

      {/* The story, opening in place; inert while closed so it's skipped */}
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <div className="grid gap-5 pb-8 sm:pl-[calc(9rem+1.5rem)]">
            <Story project={project} />
            <div
              className="flex flex-wrap items-center gap-x-6 gap-y-2"
              onPointerEnter={() => onAsk(true)}
              onPointerLeave={() => onAsk(false)}
            >
              <span className={cn(label, "text-neutral-600")}>Case study soon</span>
              <AskAboutProject title={project.title} />
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * Selected work: Arij's avatar stays fixed on one side (sticky while you scroll the section) and
 * the five projects are a list on the other. She walks in place; she stops to look when you point
 * at or focus a project, and bounces when you point at "Ask about this project". Each row opens
 * its Blur → Focus story in place, one at a time. Rows come into focus one after another.
 * The avatar is decorative; reduced motion: she stands still.
 */
export function WorkList() {
  const listRef = useRef<HTMLOListElement>(null);
  const focus = useComesIntoFocus(listRef);
  const [open, setOpen] = useState<number | null>(null);
  const [looking, setLooking] = useState(false);
  const [asking, setAsking] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setStill(reduced);
  }, []);

  const pose: Pose = still ? "idle" : asking ? "bounce" : looking ? "idle" : "walk";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.6fr)] lg:gap-16">
      {/* Arij, fixed on this side while the list scrolls (decorative) */}
      <div
        data-testid="work-avatar"
        aria-hidden="true"
        data-pose={pose}
        className="work-avatar pointer-events-none flex h-56 items-end justify-center self-start sm:h-72 lg:sticky lg:top-24 lg:h-[min(40rem,calc(100svh-8rem))]"
      >
        <Image
          src="/work/arij-avatar.png"
          alt=""
          width={401}
          height={1200}
          className="h-full w-auto drop-shadow-[0_18px_24px_rgb(0_0_0/0.16)]"
        />
      </div>

      <ol ref={listRef} aria-label="Projects" data-focus={focus} className="work-list">
        {PROJECTS.map((p, i) => (
          <Row
            key={p.title}
            project={p}
            index={i}
            open={open === i}
            onToggle={() => setOpen((o) => (o === i ? null : i))}
            onLook={setLooking}
            onAsk={setAsking}
          />
        ))}
      </ol>
    </div>
  );
}
