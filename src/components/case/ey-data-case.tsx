import Link from "next/link";
import { cn } from "@/lib/utils";
import { workAnchor } from "@/components/work/projects";
import { EY_DATA, type Screen } from "./ey-data-data";
import { CaseBar, Stage, focusRing, label } from "./case-page";

const display = "font-display leading-[0.9] font-extrabold uppercase [font-stretch:75%]";
const pad = (v: number) => String(v).padStart(2, "0");

/** A section's head: its Blur / Explore / Focus stage, number and title on the left */
function Head({ id, stage, eyebrow, title }: { id: string; stage?: string; eyebrow: string; title: string }) {
  return (
    <div className="grid content-start gap-3">
      {stage && <Stage>{stage}</Stage>}
      <p className={cn(label, "text-neutral-600")}>{eyebrow}</p>
      <h2 id={id} className={cn(display, "text-4xl sm:text-5xl")}>
        {title}
      </h2>
    </div>
  );
}

function Bullet() {
  return <span aria-hidden="true" className="mt-2.5 size-2 shrink-0 bg-brand" />;
}

/** One key screen: its capture from the site, in a frame, with a numbered caption */
function ScreenShot({ screen, n }: { screen: Screen; n: number }) {
  return (
    <figure className="grid content-start gap-3">
      <div className="overflow-hidden rounded-[14px] border border-black/10 bg-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- plain screenshots, already sized */}
        <img src={screen.src} alt={screen.alt} width={screen.w} height={screen.h} loading="lazy" className="block h-auto w-full" />
      </div>
      <figcaption className="flex gap-3 text-base leading-relaxed text-neutral-700">
        <span className={cn(label, "shrink-0 pt-1 text-neutral-950")}>{pad(n)}</span>
        <span>
          <strong className="font-medium text-neutral-950">{screen.title}.</strong> {screen.caption}
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * The EY Canada Data Modernization Platform case study, its own page (/work/ey-data-modernization), in the
 * site's style (black, white, pink; the display face for titles). Blur → Explore → Focus: the problem;
 * a map of the three roles; then the decisions, the key screens and the accessibility notes. Words
 * from Arij's "GenAI architecture" board and her CV. [OPEN: EY Canada] research and results.
 */
export function EyDataCase() {
  const c = EY_DATA;
  const back = workAnchor("/work/ey-data-modernization");
  return (
    <div className="tone-light min-h-svh bg-neutral-50 text-neutral-950">
      <CaseBar back={back} />

      <main className="case-arrive mx-auto grid max-w-6xl gap-24 px-4 pt-32 pb-32 sm:px-10 sm:pt-40">
        {/* Hero */}
        <section aria-labelledby="case-title" className="grid gap-10">
          <div className="grid gap-5">
            <p className={cn(label, "text-neutral-600")}>Case study · {c.number}</p>
            <h1 id="case-title" className={cn(display, "text-[clamp(3.5rem,10vw,8.5rem)] leading-[0.86]")}>
              {c.title}
            </h1>
            <p className="max-w-[30ch] text-2xl font-medium sm:text-3xl">{c.tagline}</p>
            <p className="max-w-[60ch] text-xl leading-relaxed text-neutral-700">{c.intro}</p>
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {c.tags.map((t) => (
                <li key={t} className={cn(label, "border-[1.5px] border-brand px-3 py-1.5 tracking-[0.14em]")}>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <ScreenShot screen={c.screens[1]!} n={2} />
          <dl className="grid gap-6 border-t border-black/15 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {c.meta.map(([term, text]) => (
              <div key={term} className="grid gap-1">
                <dt className={cn(label, "text-neutral-600")}>{term}</dt>
                <dd className="text-lg">{text}</dd>
              </div>
            ))}
          </dl>
          <ul aria-label="In numbers" className="grid gap-6 sm:grid-cols-3">
            {c.figures.map(([value, text]) => (
              <li key={text} className="grid gap-1 border-t-[3px] border-neutral-950 pt-4">
                <span className={cn(display, "text-6xl")}>{value}</span>
                <span className="text-neutral-700">{text}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Blur: the problem */}
        <section aria-labelledby="case-blur" className="grid gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
          <Head id="case-blur" stage="Blur" eyebrow="01 · The problem" title={c.problem.heading} />
          <div className="grid gap-6">
            <p className="text-xl leading-relaxed">{c.problem.statement}</p>
            <div className="grid gap-3">
              <h3 className={cn(label, "text-neutral-600")}>How might we…</h3>
              <ul className="grid gap-3">
                {c.problem.hmw.map((q) => (
                  <li key={q} className="border-l-[3px] border-brand pl-4 text-lg leading-relaxed">
                    …{q}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Explore: the content audit */}
        <section aria-labelledby="case-research" className="grid gap-10">
          <Head id="case-research" stage="Explore" eyebrow="02 · The roles" title={c.research.heading} />
          <p className="max-w-[64ch] border-l-[3px] border-brand pl-4 text-lg leading-relaxed text-neutral-700">{c.research.note}</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left">
              <caption className="sr-only">The three roles: what each one does and what the screens give it</caption>
              <thead>
                <tr className={cn(label, "text-neutral-600")}>
                  <th scope="col" className="border-b border-black/15 py-3 pr-4 font-normal">
                    {c.research.cols[0]}
                  </th>
                  <th scope="col" className="border-b border-black/15 py-3 pr-4 font-normal">
                    {c.research.cols[1]}
                  </th>
                  <th scope="col" className="border-b border-black/15 py-3 font-normal">
                    {c.research.cols[2]}
                  </th>
                </tr>
              </thead>
              <tbody>
                {c.research.rows.map(([section, job, built]) => (
                  <tr key={section} className="align-top">
                    <th scope="row" className="border-b border-black/15 py-4 pr-4 text-lg font-medium">
                      {section}
                    </th>
                    <td className="border-b border-black/15 py-4 pr-4 text-neutral-700">{job}</td>
                    <td className="border-b border-black/15 py-4 leading-relaxed">{built}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Focus: decisions, screens, accessibility */}
        <section aria-labelledby="case-decisions" className="grid gap-10">
          <Head id="case-decisions" stage="Focus" eyebrow="03 · Design decisions" title={c.decisions.heading} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left">
              <caption className="sr-only">Design decisions: what was done and why</caption>
              <thead>
                <tr className={cn(label, "text-neutral-600")}>
                  <th scope="col" className="border-b border-black/15 py-3 pr-4 font-normal">
                    {c.decisions.cols[0]}
                  </th>
                  <th scope="col" className="border-b border-black/15 py-3 pr-4 font-normal">
                    {c.decisions.cols[1]}
                  </th>
                  <th scope="col" className="border-b border-black/15 py-3 font-normal">
                    {c.decisions.cols[2]}
                  </th>
                </tr>
              </thead>
              <tbody>
                {c.decisions.rows.map(([area, decision, why]) => (
                  <tr key={area} className="align-top">
                    <th scope="row" className="border-b border-black/15 py-4 pr-4 text-lg font-medium">
                      {area}
                    </th>
                    <td className="border-b border-black/15 py-4 pr-4 leading-relaxed">{decision}</td>
                    <td className="border-b border-black/15 py-4 leading-relaxed text-neutral-700">{why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="case-screens" className="grid gap-10">
          <Head id="case-screens" eyebrow="04 · The key screens" title="Four screens and a flow" />
          <div className="grid gap-12 md:grid-cols-2 md:gap-x-8">
            {c.screens.map((s, i) => (
              <ScreenShot key={s.title} screen={s} n={i + 1} />
            ))}
          </div>
        </section>

        <section aria-labelledby="case-a11y" className="grid gap-8 md:grid-cols-2 md:gap-16">
          <div className="grid content-start gap-4">
            <h2 id="case-a11y" className={cn(display, "text-4xl")}>
              Accessibility notes
            </h2>
            <ul className="grid gap-2">
              {c.decisions.a11y.map((a) => (
                <li key={a} className="flex gap-3 text-lg leading-relaxed">
                  <Bullet />
                  {a}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid content-start gap-4">
            <h2 className={cn(display, "text-4xl")}>Next steps</h2>
            <ul className="grid gap-2">
              {c.decisions.next.map((a) => (
                <li key={a} className="flex gap-3 text-lg leading-relaxed">
                  <Bullet />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="case-outcome" className="grid gap-8 rounded-[14px] bg-[#111111] p-8 text-white sm:p-12">
          <p className={cn(label, "text-white/70")}>Outcome</p>
          {/* [DRAFT COPY] [OPEN: EY Canada] results to add once there are any */}
          <h2 id="case-outcome" className="max-w-[28ch] text-3xl leading-snug font-medium sm:text-4xl">
            One place to see a whole migration, judge each piece, convert it with an LLM and test the result, with a flow for each
            role.
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link href={back} className={cn(focusRing, "flex min-h-11 items-center gap-2 rounded-[9px] border border-white/30 px-4 text-sm hover:border-white")}>
              <span aria-hidden="true">←</span> Back to the work
            </Link>
            <Link href="/#contact" className={cn(focusRing, "flex min-h-11 items-center rounded-[9px] bg-[#ff0045] px-4 text-sm font-medium text-black")}>
              Let&apos;s talk
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
