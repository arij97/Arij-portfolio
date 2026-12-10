import { cn } from "@/lib/utils";
import { AskAboutProject } from "./ask-about-project";
import { FocusCard } from "./focus-card";
import { PROJECTS, type Project } from "./projects";

const label = "font-mono text-[11px] tracking-[0.2em] uppercase";

/**
 * "Case study soon" (honest state, no dead links) plus a way to unblur the project now:
 * ask the assistant about it.
 */
function Soon({ project }: { project: Project }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <span className={cn(label, "text-neutral-600")}>Case study soon</span>
      <AskAboutProject title={project.title} />
    </div>
  );
}

/**
 * Decorative preview until real visuals exist: the project's word in big condensed type.
 * On devices that can hover, it starts blurred and comes into focus on hover (the site's theme).
 * Phones, and reduced motion, always see it sharp.
 */
function Preview({ project, className }: { project: Project; className?: string }) {
  return (
    <div
      data-testid="work-preview"
      aria-hidden="true"
      className={cn(
        "relative flex items-end overflow-hidden border border-black/10 bg-black/[0.03] p-5",
        className,
      )}
    >
      <span
        className={cn(
          "font-display leading-[0.8] font-extrabold text-neutral-900 uppercase [font-stretch:75%]",
          "transition-[filter,opacity] duration-500 ease-out motion-reduce:transition-none",
          "[@media(hover:hover)]:opacity-60 [@media(hover:hover)]:blur-[6px]",
          "group-hover:opacity-100 group-hover:blur-none",
          project.weight === "featured" ? "text-[clamp(3.5rem,8.5vw,7.5rem)]" : "text-[clamp(3rem,7vw,5rem)]",
        )}
      >
        {project.short}
      </span>
      {PROJECTS.indexOf(project) === 0 && (
        // The one accent, on the page's top project only
        <span className="absolute top-5 right-5 size-3 bg-brand" />
      )}
    </div>
  );
}

/** Blur → (Explore →) Focus: the problem in gray, the outcome in white. */
function Story({ project, short = false }: { project: Project; short?: boolean }) {
  const rows: [string, string][] = short
    ? [
        ["Blur", project.blur],
        ["Focus", project.focus],
      ]
    : [
        ["Blur", project.blur],
        ["Explore", project.explore],
        ["Focus", project.focus],
      ];
  return (
    <dl className="grid gap-4">
      {rows.map(([term, text]) => (
        <div key={term} className="grid gap-1 sm:grid-cols-[6rem_1fr] sm:gap-4">
          <dt className={cn(label, term === "Focus" ? "text-neutral-950" : "text-neutral-600")}>{term}</dt>
          <dd className={cn("leading-relaxed", term === "Focus" ? "text-neutral-950" : "text-neutral-600")}>
            {text}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Featured cards alternate: the second one mirrors, preview on the right (phones always stack preview first). */
function Featured({ project, index, mirrored = false }: { project: Project; index: number; mirrored?: boolean }) {
  const id = `work-${index}`;
  return (
    <FocusCard aria-labelledby={id} className="group grid gap-8 border-t border-black/15 pt-8 md:grid-cols-2 md:gap-12">
      <Preview project={project} className={cn("aspect-[4/3]", mirrored && "md:order-last")} />
      <div className="flex flex-col gap-6">
        <p className={cn(label, "text-neutral-950")}>{String(index + 1).padStart(2, "0")} · Featured</p>
        <div className="grid gap-2">
          <h3 id={id} className="font-display text-4xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-5xl">
            {project.title}
          </h3>
          <p className={cn(label, "text-neutral-600")}>{project.tag}</p>
        </div>
        <Story project={project} />
        <Soon project={project} />
      </div>
    </FocusCard>
  );
}

function Medium({ project, index }: { project: Project; index: number }) {
  const id = `work-${index}`;
  return (
    <FocusCard aria-labelledby={id} className="group flex flex-col gap-5 border-t border-black/15 pt-6">
      <Preview project={project} className="aspect-[16/9]" />
      <p className={cn(label, "text-neutral-600")}>{String(index + 1).padStart(2, "0")}</p>
      <div className="grid gap-2">
        <h3 id={id} className="font-display text-3xl leading-[0.95] font-extrabold uppercase [font-stretch:75%]">
          {project.title}
        </h3>
        <p className={cn(label, "text-neutral-600")}>{project.tag}</p>
      </div>
      <Story project={project} short />
      <Soon project={project} />
    </FocusCard>
  );
}

function Compact({ project, index }: { project: Project; index: number }) {
  const id = `work-${index}`;
  return (
    <FocusCard
      aria-labelledby={id}
      className="grid gap-2 border-t border-black/15 py-6 md:grid-cols-[3rem_1.2fr_2fr_auto] md:items-baseline md:gap-6"
    >
      <p className={cn(label, "text-neutral-600")}>{String(index + 1).padStart(2, "0")}</p>
      <div className="grid gap-1">
        <h3 id={id} className="font-display text-2xl leading-none font-extrabold uppercase [font-stretch:75%]">
          {project.title}
        </h3>
        <p className={cn(label, "text-neutral-600")}>{project.tag}</p>
      </div>
      <p className="leading-relaxed text-neutral-600">{project.focus}</p>
      <Soon project={project} />
    </FocusCard>
  );
}

/**
 * Selected work, ranked: two featured projects, two medium, one compact.
 * A light section (off-white): muted text is neutral-600 for AA contrast on white,
 * and the accent appears only as the #1 project's square (small #ff3b12 text fails on white).
 */
export function WorkSection() {
  const featured = PROJECTS.filter((p) => p.weight === "featured");
  const medium = PROJECTS.filter((p) => p.weight === "medium");
  const compact = PROJECTS.filter((p) => p.weight === "compact");
  const indexOf = (p: Project) => PROJECTS.indexOf(p);

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="relative z-20 scroll-mt-20 bg-neutral-50 px-4 py-24 text-neutral-950 sm:px-10 sm:py-32"
    >
      <div className="mb-14 grid gap-3">
        <p className={cn(label, "text-neutral-600")}>Work</p>
        <h2 id="work-heading" className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl">
          Selected work
        </h2>
        {/* From the previous site */}
        <p className="max-w-[60ch] text-neutral-600">
          From the problem as it arrived to the product that shipped.
        </p>
      </div>

      <div className="grid gap-16">
        {featured.map((p, i) => (
          <Featured key={p.title} project={p} index={indexOf(p)} mirrored={i % 2 === 1} />
        ))}
        <div className="grid gap-16 md:grid-cols-2 md:gap-10">
          {medium.map((p) => (
            <Medium key={p.title} project={p} index={indexOf(p)} />
          ))}
        </div>
        <div>
          {compact.map((p) => (
            <Compact key={p.title} project={p} index={indexOf(p)} />
          ))}
        </div>
      </div>
    </section>
  );
}
