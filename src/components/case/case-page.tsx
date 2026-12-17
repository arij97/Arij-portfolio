import Link from "next/link";
import { LogoMark } from "@/components/site-logo";
import { cn } from "@/lib/utils";
import { workAnchor } from "@/components/work/projects";
import { CORTEX, type Shot } from "./cortex-data";

export const label = "font-mono text-xs tracking-[0.2em] uppercase";
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

/** A screenshot in a frame: rounded, a hairline edge and a soft shadow. */
function Frame({ shot, priority = false, className }: { shot: Shot; priority?: boolean; className?: string }) {
  return (
    <figure className={cn("overflow-hidden rounded-[14px] border border-black/10 bg-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- plain screenshots, already sized */}
      <img
        src={shot.src}
        alt={shot.alt}
        width={1440}
        height={900}
        loading={priority ? "eager" : "lazy"}
        className="block h-auto w-full"
      />
    </figure>
  );
}

/** The small dark bar on a case page: back to the work, home, Let's talk */
export function CaseBar({ back }: { back: string }) {
  return (
      <header className="fixed inset-x-0 top-3 z-30 flex justify-center px-4 sm:top-4">
        <div className="flex h-14 w-full max-w-[60rem] items-center gap-1 rounded-[14px] bg-[#111111] pr-2 pl-2 text-white shadow-[0_18px_40px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
          <Link
            href={back}
            className={cn(focusRing, "flex min-h-11 items-center gap-2 rounded-md px-3 text-sm text-white/80 hover:text-white")}
          >
            <span aria-hidden="true">←</span> All work
          </Link>
          <Link href="/" aria-label="Arij Ben Hammadi, home" className={cn(focusRing, "mx-auto flex min-h-11 items-center rounded-md px-2")}>
            <LogoMark className="h-6 w-auto fill-white" />
          </Link>
          <Link
            href="/#contact"
            className={cn(focusRing, "flex min-h-11 items-center rounded-[9px] bg-[#ff0045] px-4 text-sm font-medium text-black")}
          >
            Let&apos;s talk
          </Link>
        </div>
      </header>
  );
}

/** A Blur / Explore / Focus label, like the case studies on the home page. */
export function Stage({ children }: { children: string }) {
  return <p className={cn(label, "text-brand")}>{children}</p>;
}

/**
 * The Cortex case study, its own page (/work/cortex). The home page's View case zooms the Cortex
 * screenshot up to fill the screen and lands here, on the same screenshot (work-list.tsx).
 * A light page: the story told Blur → Explore → Focus, each tool with its screenshot. A small dark
 * bar at the top leads back to the work and to Let's talk.
 */
export function CortexCase() {
  const c = CORTEX;
  const back = workAnchor("/work/cortex");
  return (
    <div className="tone-light min-h-svh bg-neutral-50 text-neutral-950">
      <CaseBar back={back} />

      <main className="case-arrive mx-auto grid max-w-6xl gap-24 px-4 pt-32 pb-32 sm:px-10 sm:pt-40">
        {/* Hero: the same screenshot the zoom ends on */}
        <section aria-labelledby="case-title" className="grid gap-10">
          <div className="grid gap-5">
            <p className={cn(label, "text-neutral-600")}>
              Case study · {c.number}
            </p>
            <h1
              id="case-title"
              className="font-display text-[clamp(3.5rem,10vw,8.5rem)] leading-[0.86] font-extrabold uppercase [font-stretch:75%]"
            >
              {c.title}
            </h1>
            {/* [DRAFT COPY] */}
            <p className="max-w-[30ch] text-2xl font-medium sm:text-3xl">{c.tagline}</p>
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {c.tags.map((t) => (
                <li key={t} className={cn(label, "border-[1.5px] border-brand px-3 py-1.5 tracking-[0.14em]")}>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <Frame shot={c.hero} priority />
          <dl className="grid gap-6 border-t border-black/15 pt-6 sm:grid-cols-3">
            {c.meta.map(([term, text]) => (
              <div key={term} className="grid gap-1">
                <dt className={cn(label, "text-neutral-600")}>{term}</dt>
                <dd className="text-lg">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Blur: the problem */}
        <section aria-labelledby="case-blur" className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
          <div className="grid content-start gap-3">
            <Stage>Blur</Stage>
            <h2 id="case-blur" className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%]">
              The problem
            </h2>
          </div>
          <div className="grid gap-4 text-xl leading-relaxed">
            {c.problem.map((p) => (
              <p key={p} className="text-neutral-700 first:text-neutral-950">
                {p}
              </p>
            ))}
          </div>
        </section>

        {/* Explore: the thesis */}
        <section aria-labelledby="case-explore" className="grid gap-10">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
            <div className="grid content-start gap-3">
              <Stage>Explore</Stage>
              <h2 id="case-explore" className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%]">
                Brain-first
              </h2>
            </div>
            <div className="grid gap-6">
              <blockquote className="border-l-[3px] border-brand pl-6 text-2xl leading-snug font-medium sm:text-3xl">
                {c.thesis.quote}
              </blockquote>
              <p className="text-xl leading-relaxed text-neutral-700">{c.thesis.body}</p>
            </div>
          </div>
          <Frame shot={c.thesis.shot} />
        </section>

        {/* Focus: what Cortex does, tool by tool */}
        <section aria-labelledby="case-focus" className="grid gap-16">
          <div className="grid gap-3">
            <Stage>Focus</Stage>
            <h2 id="case-focus" className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%]">
              What Cortex does
            </h2>
          </div>
          {c.tools.map((tool, i) => (
            <article key={tool.name} className="grid gap-8">
              <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
                <div className="grid content-start gap-2">
                  <p className={cn(label, "text-neutral-600")}>
                    {String(i + 1).padStart(2, "0")} · {tool.eyebrow}
                  </p>
                  <h3 className="font-display text-4xl leading-[0.95] font-extrabold uppercase [font-stretch:75%]">{tool.name}</h3>
                </div>
                <div className="grid gap-4">
                  <p className="text-xl leading-relaxed">{tool.body}</p>
                  <ul className="grid gap-2">
                    {tool.points.map((p) => (
                      <li key={p} className="flex gap-3 text-lg leading-relaxed text-neutral-700">
                        <span aria-hidden="true" className="mt-2.5 size-2 shrink-0 bg-brand" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              {"shot" in tool && tool.shot ? <Frame shot={tool.shot} /> : null}
            </article>
          ))}
          <p className="max-w-[60ch] text-sm text-neutral-600">{c.note}</p>
        </section>

        {/* The outcome, and where next */}
        <section aria-labelledby="case-outcome" className="grid gap-8 rounded-[14px] bg-[#111111] p-8 text-white sm:p-12">
          <p className={cn(label, "text-white/60")}>Outcome</p>
          <h2 id="case-outcome" className="max-w-[24ch] text-3xl leading-snug font-medium sm:text-4xl">
            {c.outcome}
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link
              href={back}
              className={cn(focusRing, "flex min-h-11 items-center gap-2 rounded-[9px] border border-white/30 px-4 text-sm hover:border-white")}
            >
              <span aria-hidden="true">←</span> Back to the work
            </Link>
            <Link
              href="/#contact"
              className={cn(focusRing, "flex min-h-11 items-center rounded-[9px] bg-[#ff0045] px-4 text-sm font-medium text-black")}
            >
              Let&apos;s talk
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
