import Link from "next/link";
import { cn } from "@/lib/utils";
import { workAnchor } from "@/components/work/projects";
import { AI_RE, type Screen } from "./ai-re-data";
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

/** A small black bullet square before a line */
function Bullet() {
  return <span aria-hidden="true" className="mt-2.5 size-2 shrink-0 bg-brand" />;
}

/**
 * One key screen: its export from the canvas in a frame, or, until it's exported, a plain labelled
 * placeholder the same shape (so the page never shows a broken image). [OPEN: AI-RE screens]
 */
function ScreenShot({ screen, n }: { screen: Screen; n: number }) {
  return (
    <figure className="grid gap-3">
      {screen.src ? (
        <div className="overflow-hidden rounded-[14px] border border-black/10 bg-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain screenshots, already sized */}
          <img src={screen.src} alt={screen.alt ?? `AI-RE: ${screen.title}`} width={1440} height={screen.h ?? 1000} loading="lazy" className="block h-auto w-full" />
        </div>
      ) : (
        <div
          data-testid="screen-placeholder"
          className="grid aspect-[16/10] place-items-center border border-dashed border-black/30 bg-white text-center"
        >
          <span className="grid gap-2 px-6">
            <span aria-hidden="true" className="mx-auto size-3 bg-brand" />
            <span className={cn(label, "text-neutral-700")}>Screen to come · {screen.title}</span>
          </span>
        </div>
      )}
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
 * The AI-RE case study, its own page (/work/ai-re), in the site's style (black, white, pink; the
 * display face for titles). The story runs Blur → Explore → Focus: the problem and the audit;
 * personas, a user journey and the information architecture; then the design decisions, the key
 * screens and the accessibility baseline. Words from Arij's AI-RE case study canvas.
 */
export function AiReCase() {
  const c = AI_RE;
  const back = workAnchor("/work/ai-re");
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
          <ScreenShot screen={c.screens[2]!} n={3} />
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
              <li key={value} className="grid gap-1 border-t-[3px] border-neutral-950 pt-4">
                <span className={cn(display, "text-6xl")}>{value}</span>
                <span className="text-neutral-700">{text}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Blur: the problem, and the audit */}
        <section aria-labelledby="case-blur" className="grid gap-12">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
            <Head id="case-blur" stage="Blur" eyebrow="01 · Audit & problem" title={c.problem.heading} />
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
          </div>
          <div className="grid gap-4">
            <h3 className={cn(label, "text-neutral-600")}>Heuristic audit of the MVP · {c.findings.length} key findings</h3>
            <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {c.findings.map((f, i) => (
                <li key={f.title} className="grid content-start gap-2 border border-black/15 bg-white p-5">
                  <span className="flex items-center justify-between gap-3">
                    <span className={cn(label, "text-neutral-950")}>{pad(i + 1)}</span>
                    {/* severity in words, not colour alone */}
                    <span
                      className={cn(
                        label,
                        "px-2 py-1 text-[11px]",
                        f.severity === "High" ? "bg-neutral-950 text-white" : f.severity === "Medium" ? "border border-neutral-950" : "text-neutral-700",
                      )}
                    >
                      {f.severity}
                    </span>
                  </span>
                  <span className="text-lg font-medium">{f.title}</span>
                  <span className="leading-relaxed text-neutral-700">{f.body}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Explore: personas, the journey, the structure */}
        <section aria-labelledby="case-personas" className="grid gap-10">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
            <Head id="case-personas" stage="Explore" eyebrow="02 · Personas" title={c.personas.heading} />
            <p className="self-end text-lg leading-relaxed text-neutral-700">{c.personas.note}</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {c.personas.people.map((p, i) => (
              <article key={p.name} className={cn("grid content-start gap-5 border p-6", i === 0 ? "border-neutral-950 bg-white" : "border-black/15 bg-white")}>
                <header className="grid gap-1">
                  <h3 className={cn(display, "text-3xl")}>{p.name}</h3>
                  <p className={cn(label, "text-neutral-600")}>{p.role}</p>
                </header>
                <blockquote className="border-l-[3px] border-brand pl-4 text-lg leading-snug font-medium">{p.quote}</blockquote>
                <div className="grid gap-2">
                  <h4 className={cn(label, "text-neutral-600")}>Goals</h4>
                  <ul className="grid gap-1.5">
                    {p.goals.map((g) => (
                      <li key={g} className="flex gap-3 leading-relaxed">
                        <Bullet />
                        {g}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="grid gap-2">
                  <h4 className={cn(label, "text-neutral-600")}>Frustrations</h4>
                  <ul className="grid gap-1.5">
                    {p.frustrations.map((g) => (
                      <li key={g} className="flex gap-3 leading-relaxed text-neutral-700">
                        <span aria-hidden="true" className="mt-2.5 size-2 shrink-0 border border-neutral-950" />
                        {g}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="border-t border-black/15 pt-4 leading-relaxed">
                  <strong className="font-medium">Designed for them: </strong>
                  {p.designed}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="case-journey" className="grid gap-10">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
            <Head id="case-journey" eyebrow="03 · User journey" title={c.journey.heading} />
            <p className="self-end text-lg leading-relaxed text-neutral-700">{c.journey.note}</p>
          </div>
          <ol className="grid gap-4 lg:grid-cols-5">
            {c.journey.steps.map((s, i) => (
              <li key={s.step} className="grid content-start gap-3 border border-black/15 bg-white p-5">
                <p className={cn(label, "bg-neutral-950 px-3 py-2 text-white")}>
                  {i + 1} · {s.step}
                </p>
                <dl className="grid gap-3 text-sm leading-relaxed">
                  <div className="grid gap-0.5">
                    <dt className={cn(label, "text-[11px] text-neutral-600")}>Doing</dt>
                    <dd>{s.doing}</dd>
                  </div>
                  <div className="grid gap-0.5">
                    <dt className={cn(label, "text-[11px] text-neutral-600")}>Thinking</dt>
                    <dd className="italic">{s.thinking}</dd>
                  </div>
                  <div className="grid gap-0.5">
                    <dt className={cn(label, "text-[11px] text-neutral-600")}>Feeling</dt>
                    <dd className="font-medium">{s.feeling}</dd>
                  </div>
                  <div className="grid gap-0.5 border-t border-black/15 pt-3">
                    <dt className={cn(label, "text-[11px] text-neutral-600")}>Pain point (MVP)</dt>
                    <dd className="text-neutral-700">{s.pain}</dd>
                  </div>
                  <div className="grid gap-0.5 bg-[#ffe5ec] p-3">
                    <dt className={cn(label, "text-[11px] text-neutral-950")}>Opportunity → feature</dt>
                    <dd>{s.opportunity}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="case-ia" className="grid gap-10">
          <Head id="case-ia" eyebrow="04 · Information architecture" title={c.ia.heading} />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {c.ia.sections.map(([name, items]) => (
              <div key={name} className="grid content-start gap-2 border border-black/15 bg-white p-5">
                <h3 className={cn(display, "text-2xl")}>{name}</h3>
                <p className="leading-relaxed text-neutral-700">{items}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[...c.ia.signedOut, ...c.ia.always].map(([name, items]) => (
              <p key={name} className="leading-relaxed">
                <strong className="font-medium">{name}: </strong>
                <span className="text-neutral-700">{items}</span>
              </p>
            ))}
          </div>
          <div className="grid gap-3">
            <h3 className={cn(label, "text-neutral-600")}>The primary flow</h3>
            <ol className="flex flex-wrap items-center gap-2">
              {c.ia.path.map((step, i) => (
                <li key={step} className="flex items-center gap-2">
                  <span className={cn("border px-3 py-1.5 text-sm", i === c.ia.path.length - 1 ? "border-brand bg-brand text-black" : "border-black/20 bg-white")}>
                    {step}
                  </span>
                  {i < c.ia.path.length - 1 && <span aria-hidden="true">→</span>}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Focus: the decisions, the screens, accessibility */}
        <section aria-labelledby="case-decisions" className="grid gap-10">
          <Head id="case-decisions" stage="Focus" eyebrow="05 · Design decisions" title={c.decisions.heading} />
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Design decisions: what the MVP did, and what the redesign does</caption>
            <thead>
              <tr className={cn(label, "text-neutral-600")}>
                <th scope="col" className="border-b border-black/15 py-3 pr-4 font-normal">
                  Area
                </th>
                <th scope="col" className="border-b border-black/15 py-3 pr-4 font-normal">
                  Before
                </th>
                <th scope="col" className="border-b border-black/15 py-3 font-normal">
                  After
                </th>
              </tr>
            </thead>
            <tbody>
              {c.decisions.rows.map(([area, before, after]) => (
                <tr key={area} className="align-top">
                  <th scope="row" className="border-b border-black/15 py-4 pr-4 text-lg font-medium">
                    {area}
                  </th>
                  <td className="border-b border-black/15 py-4 pr-4 text-neutral-600">{before}</td>
                  <td className="border-b border-black/15 py-4 leading-relaxed">{after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="case-screens" className="grid gap-10">
          <Head id="case-screens" eyebrow="06 · The key screens" title="Sixteen screens, eight to see" />
          <div className="grid gap-12 md:grid-cols-2 md:gap-x-8">
            {c.screens.map((s, i) => (
              <ScreenShot key={s.title} screen={s} n={i + 1} />
            ))}
          </div>
        </section>

        <section aria-labelledby="case-a11y" className="grid gap-8 md:grid-cols-2 md:gap-16">
          <div className="grid content-start gap-4">
            <h2 id="case-a11y" className={cn(display, "text-4xl")}>
              Accessibility baseline · WCAG 2.2 AA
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
          {/* [DRAFT COPY] [OPEN: AI-RE] results to add once measured */}
          <h2 id="case-outcome" className="max-w-[28ch] text-3xl leading-snug font-medium sm:text-4xl">
            Quiet by default, loud only when it matters: the urgent work first, answers people can trust, and a
            product the whole site team can use.
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link href={back} className={cn(focusRing, "flex min-h-11 items-center gap-2 rounded-[9px] border border-white/30 px-4 text-sm hover:border-white")}>
              <span aria-hidden="true">←</span> Back to the work
            </Link>
            <Link href="/#contact" className={cn(focusRing, "flex min-h-11 items-center rounded-[9px] bg-brand px-4 text-sm font-medium text-black")}>
              Let&apos;s talk
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
