"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { AskAboutProject } from "./ask-about-project";
import { FocusCard } from "./focus-card";
import { PROJECTS, type Project } from "./projects";
import { WorkShot } from "./work-shot";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");
/** Tiles come into focus one after another (ms). */
const STAGGER = 120;

/** "Case study soon" (honest state, no dead links) plus a way to unblur the project now. */
function Soon({ project }: { project: Project }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <span className={cn(label, "text-neutral-600")}>Case study soon</span>
      <AskAboutProject title={project.title} />
    </div>
  );
}

/** Blur → (Explore →) Focus: the problem in grey, the outcome in black. */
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
    <dl className="grid gap-3">
      {rows.map(([term, text]) => {
        const tone = term === "Focus" ? "text-neutral-950" : "text-neutral-600";
        return (
          <div key={term} className="grid gap-1">
            <dt className={cn(label, tone)}>{term}</dt>
            <dd className={cn("leading-relaxed", tone)}>{text}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Number, title and tag. Featured titles are the biggest on the grid. */
function Head({ project, index, id }: { project: Project; index: number; id: string }) {
  const featured = project.weight === "featured";
  return (
    <div className="grid gap-3">
      <p className={cn(label, "flex items-center gap-2 text-neutral-950")}>
        {featured && <span aria-hidden="true" className="size-2 bg-brand" />}
        {pad(index + 1)}
        {featured && " · Featured"}
      </p>
      <div className="grid gap-2">
        <h3
          id={id}
          className={cn(
            "font-display leading-[0.95] font-extrabold uppercase [font-stretch:75%]",
            featured ? "text-4xl lg:text-5xl" : "text-2xl",
          )}
        >
          {project.title}
        </h3>
        <p className={cn(label, "text-neutral-600")}>{project.tag}</p>
      </div>
    </div>
  );
}

/**
 * One project tile. Placement on large screens:
 *   ClearCompany — the biggest tile, two columns wide, story beside the title
 *   KORA         — beside it, one column, the same full story
 *   the others   — one row of three, smaller, with a short story
 */
function Tile({ project, index }: { project: Project; index: number }) {
  const id = `work-${index}`;
  const lead = index === 0;
  const featured = project.weight === "featured";
  return (
    <FocusCard
      aria-labelledby={id}
      data-weight={project.weight}
      className={cn(
        "work-tile flex flex-col gap-6 border-t border-black/15 pt-6",
        // md: featured full width, the small ones in pairs; lg: 2 + 1, then 1 + 1 + 1
        featured ? "md:col-span-2" : index === PROJECTS.length - 1 && "md:col-span-2",
        lead ? "lg:col-span-2" : "lg:col-span-1",
      )}
      style={{ transitionDelay: `${index * STAGGER}ms` } as CSSProperties}
    >
      <WorkShot
        project={project}
        featured={featured}
        top={lead}
        className={cn(
          "work-tile-shot",
          lead ? "aspect-[16/9] lg:aspect-[2/1]" : featured ? "aspect-[16/9] lg:aspect-[4/3]" : "aspect-[16/10]",
        )}
      />
      {lead ? (
        // Read in order (title, story, ask); on large screens the story moves beside the title
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:grid-rows-[auto_1fr] lg:gap-x-8">
          <Head project={project} index={index} id={id} />
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <Story project={project} />
          </div>
          <div className="lg:self-start">
            <Soon project={project} />
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          <Head project={project} index={index} id={id} />
          <Story project={project} />
          <div className="mt-auto">
            <Soon project={project} />
          </div>
        </div>
      )}
    </FocusCard>
  );
}

/**
 * Selected work, all five at once, sized by importance (ClearCompany, then KORA, then the rest).
 * Blur to focus: tiles come into focus one after another as the grid scrolls in; hovering or
 * tabbing to one keeps it sharp, framed in red, while the others soften (globals.css .work-grid).
 * Reduced motion: all simply sharp.
 */
export function WorkGrid() {
  return (
    <div
      data-testid="work-grid"
      className="work-grid grid gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-3"
    >
      {PROJECTS.map((p, i) => (
        <Tile key={p.title} project={p} index={i} />
      ))}
    </div>
  );
}
