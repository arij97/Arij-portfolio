import Link from "next/link";
import { workAnchor } from "@/components/work/projects";
import { cn } from "@/lib/utils";
import { CaseBar, Stage, focusRing, label } from "./case-page";
import { TA } from "./ta-data";

const h2 = "font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%]";
const h3 = "font-display text-3xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-4xl";

/** A pink square bullet list */
function Points({ items }: { items: readonly string[] }) {
  return (
    <ul className="grid gap-2">
      {items.map((p) => (
        <li key={p} className="flex gap-3 text-lg leading-relaxed text-neutral-700">
          <span aria-hidden="true" className="mt-2.5 size-2 shrink-0 bg-brand" />
          {p}
        </li>
      ))}
    </ul>
  );
}

/**
 * The Talent Acquisition case study, its own page (/work/talent-acquisition). In-house work, so no
 * working files: the story is told Blur → Explore → Focus with diagrams drawn in code (the hiring loop
 * and its AI touchpoints, the screening setup, its states and edge cases), then three screens from
 * the product's public website (sample data), then how it was made.
 */
export function TaCase() {
  const c = TA;
  const back = workAnchor("/work/talent-acquisition");
  return (
    <div className="tone-light min-h-svh bg-neutral-50 text-neutral-950">
      <CaseBar back={back} />

      <main className="case-arrive mx-auto grid max-w-6xl gap-24 px-4 pt-32 pb-32 sm:px-10 sm:pt-40">
        {/* Hero */}
        <section aria-labelledby="case-title" className="grid gap-10">
          <div className="grid gap-5">
            <p className={cn(label, "text-neutral-600")}>Case study · {c.number}</p>
            <h1
              id="case-title"
              className="font-display text-[clamp(3rem,9vw,7.5rem)] leading-[0.86] font-extrabold uppercase [font-stretch:75%]"
            >
              {c.title}
            </h1>
            <p className="max-w-[30ch] text-2xl font-medium sm:text-3xl">{c.tagline}</p>
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {c.tags.map((t) => (
                <li key={t} className={cn(label, "border-[1.5px] border-brand px-3 py-1.5 tracking-[0.14em]")}>
                  {t}
                </li>
              ))}
            </ul>
          </div>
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
            <h2 id="case-blur" className={h2}>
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

        {/* Explore: research and brainstorming, the hiring loop with an AI idea at every stage */}
        <section aria-labelledby="case-explore" className="grid gap-12">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
            <div className="grid content-start gap-3">
              <Stage>Explore</Stage>
              <h2 id="case-explore" className={h2}>
                Research
              </h2>
            </div>
            <div className="grid gap-6">
              <blockquote className="border-l-[3px] border-brand pl-6 text-2xl leading-snug font-medium sm:text-3xl">
                {c.research.quote}
              </blockquote>
              <p className="text-xl leading-relaxed text-neutral-700">{c.research.body}</p>
            </div>
          </div>

          <div className="grid gap-4">
            <h3 className={h3}>The hiring loop</h3>
            <p className="max-w-[60ch] text-lg text-neutral-700">
              Every stage of the recruiter&apos;s loop, what the work is there, and the AI idea brainstormed for it.
            </p>
            <ol aria-label="The hiring loop" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {c.pipeline.map((s, i) => (
                <li key={s.stage} className="grid content-start gap-3 rounded-[14px] border border-black/10 bg-white p-5">
                  <p className={cn(label, "text-neutral-600")}>{String(i + 1).padStart(2, "0")}</p>
                  <p className="text-xl font-semibold">{s.stage}</p>
                  <p className="text-neutral-700">{s.work}</p>
                  <p className="flex items-start gap-2 border-t border-black/10 pt-3 text-sm font-medium">
                    <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-[#4b0489]" />
                    <span>
                      <span className="sr-only">AI idea: </span>
                      {s.ai}
                    </span>
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Focus: AI screening, designed in full */}
        <section aria-labelledby="case-focus" className="grid gap-14">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
            <div className="grid content-start gap-3">
              <Stage>Focus</Stage>
              <h2 id="case-focus" className={h2}>
                AI screening
              </h2>
            </div>
            <p className="text-xl leading-relaxed">{c.screening.body}</p>
          </div>

          <article className="grid gap-6">
            <h3 className={h3}>Set up per job, in three rules</h3>
            <ol className="grid gap-3 md:grid-cols-3">
              {c.screening.rules.map((r, i) => (
                <li key={r.name} className="tone-fixed grid content-start gap-3 rounded-[14px] bg-black p-6 text-white">
                  <p className="flex items-baseline gap-3">
                    <span aria-hidden="true" className="font-display text-4xl font-extrabold text-brand [font-stretch:75%]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-2xl font-semibold">{r.name}</span>
                  </p>
                  <p className="leading-relaxed text-neutral-300">{r.text}</p>
                </li>
              ))}
            </ol>
          </article>

          <div className="grid gap-12 md:grid-cols-2">
            <article className="grid content-start gap-4">
              <h3 className={h3}>Three ways to send</h3>
              <Points items={c.screening.send} />
            </article>
            <article className="grid content-start gap-4">
              <h3 className={h3}>Every status designed</h3>
              <ul aria-label="Screening statuses" className="flex flex-wrap gap-2">
                {c.screening.states.map((s) => (
                  <li key={s} className={cn(label, "rounded-full border border-black/25 bg-white px-3 py-2 tracking-[0.12em]")}>
                    {s}
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <article className="grid gap-6">
            <h3 className={h3}>Edge cases, handled</h3>
            <ul className="grid gap-3 md:grid-cols-3">
              {c.screening.edges.map((e) => (
                <li key={e.name} className="grid content-start gap-2 rounded-[14px] border border-black/10 bg-white p-5">
                  <p className="text-lg font-semibold">{e.name}</p>
                  <p className="leading-relaxed text-neutral-700">{e.text}</p>
                </li>
              ))}
            </ul>
          </article>

          <blockquote className="tone-fixed grid gap-4 rounded-[14px] bg-[#4b0489] p-8 text-white sm:p-12">
            <p className="font-display text-4xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-5xl">
              {c.principle.title}
            </p>
            <p className="max-w-[60ch] text-lg leading-relaxed text-white/90">{c.principle.body}</p>
          </blockquote>
        </section>

        {/* The product today: three screens from the public website */}
        <section aria-labelledby="case-product" className="grid gap-8">
          <div className="grid gap-3">
            <p className={cn(label, "text-neutral-600")}>From clearcompany.com</p>
            <h2 id="case-product" className={h2}>
              {c.product.heading}
            </h2>
            <p className="max-w-[64ch] border-l-[3px] border-brand pl-4 text-lg leading-relaxed text-neutral-700">{c.product.note}</p>
          </div>
          <div className="grid items-start gap-10 md:grid-cols-2 md:gap-x-8">
            {c.product.screens.map((s, i) => (
              <figure key={s.title} className={cn("grid content-start gap-3", i === 2 && "md:col-span-2")}>
                <div className="overflow-hidden rounded-[14px] border border-black/10 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element -- public screenshots, already sized */}
                  <img src={s.src} alt={s.alt} width={s.w} height={s.h} loading="lazy" className={cn("mx-auto block h-auto w-full", s.w < 400 && "max-w-[20rem]")} />
                </div>
                <figcaption className="flex gap-3 text-base leading-relaxed text-neutral-700">
                  <span className={cn(label, "shrink-0 pt-1 text-neutral-950")}>{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <strong className="font-medium text-neutral-950">{s.title}.</strong> {s.caption}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* How it was made */}
        <section aria-labelledby="case-method" className="grid gap-8">
          <div className="grid gap-3">
            <p className={cn(label, "text-neutral-600")}>How I worked</p>
            <h2 id="case-method" className={h2}>
              Built with AI
            </h2>
            <p className="max-w-[60ch] text-lg text-neutral-700">
              The prototypes were made the way the product works: the AI prepares the code, and I decide what ships.
            </p>
          </div>
          <ol aria-label="How I worked" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {c.method.map((m, i) => (
              <li key={m.step} className="grid content-start gap-2 border-t-2 border-brand pt-4">
                <p className={cn(label, "text-neutral-600")}>{String(i + 1).padStart(2, "0")}</p>
                <p className="text-xl font-semibold">{m.step}</p>
                <p className="text-neutral-700">{m.text}</p>
              </li>
            ))}
          </ol>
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
