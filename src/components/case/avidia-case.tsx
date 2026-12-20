import Link from "next/link";
import { cn } from "@/lib/utils";
import { workAnchor } from "@/components/work/projects";
import { AVIDIA, type PhoneScreen } from "./avidia-data";
import { CaseBar, Stage, focusRing, label } from "./case-page";

const display = "font-display leading-[0.9] font-extrabold uppercase [font-stretch:75%]";
const pad = (v: number) => String(v).padStart(2, "0");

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

/** One phone screen, in a phone-shaped frame, with its caption */
function Phone({ screen, n, priority = false }: { screen: PhoneScreen; n?: number; priority?: boolean }) {
  return (
    <figure className="grid content-start gap-3">
      <div className="overflow-hidden rounded-[28px] border border-black/15 bg-white shadow-[0_30px_60px_-34px_rgb(0_0_0/0.45)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- plain screenshots, already sized */}
        <img src={screen.src} alt={screen.alt} width={780} height={screen.h ?? 1688} loading={priority ? "eager" : "lazy"} className="block h-auto w-full" />
      </div>
      {n !== undefined && (
        <figcaption className="flex gap-3 leading-relaxed text-neutral-700">
          <span className={cn(label, "shrink-0 pt-1 text-neutral-950")}>{pad(n)}</span>
          <span>
            <strong className="font-medium text-neutral-950">{screen.title}.</strong> {screen.caption}
          </span>
        </figcaption>
      )}
    </figure>
  );
}

/** A plain table with real headers; scrolls sideways in its own box on a phone, never the page */
function Table({ caption, head, rows, rowHeader = true }: { caption: string; head: readonly string[]; rows: readonly (readonly string[])[]; rowHeader?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className={cn(label, "text-neutral-600")}>
            {head.map((h) => (
              <th key={h} scope="col" className="border-b border-black/15 py-3 pr-4 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.join("|")} className="align-top">
              {r.map((cell, i) =>
                i === 0 && rowHeader ? (
                  <th key={i} scope="row" className="border-b border-black/15 py-4 pr-4 font-medium">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className={cn("border-b border-black/15 py-4 pr-4 leading-relaxed", i === 1 && head.length > 3 ? "text-neutral-600" : "")}>
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The Avidia case study, its own page (/work/avidia), in the site's style. Blur → Explore → Focus:
 * the context and the audit; the research (methods, personas, the leave request before and after,
 * principles) and the process; then the design decisions, the redesigned phone screens,
 * accessibility and the design system. Words from Arij's Avidia canvas.
 */
export function AvidiaCase() {
  const c = AVIDIA;
  const back = workAnchor("/work/avidia");
  const [home, leave, request] = [c.screens[1]!, c.screens[2]!, c.screens[3]!];
  return (
    <div className="tone-light min-h-svh bg-neutral-50 text-neutral-950">
      <CaseBar back={back} />

      <main className="case-arrive mx-auto grid max-w-6xl gap-24 px-4 pt-32 pb-32 sm:px-10 sm:pt-40">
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
          {/* three phones side by side (one on small phones) */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <Phone screen={home} priority />
            <div className="hidden sm:block">
              <Phone screen={leave} priority />
            </div>
            <div className="hidden sm:block">
              <Phone screen={request} priority />
            </div>
          </div>
          <dl className="grid gap-6 border-t border-black/15 pt-6 sm:grid-cols-2 lg:grid-cols-5">
            {c.meta.map(([term, text]) => (
              <div key={term} className="grid gap-1">
                <dt className={cn(label, "text-neutral-600")}>{term}</dt>
                <dd className="text-lg">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="case-context" className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
          <Head id="case-context" eyebrow="01 · Context" title="The employee side of an HR platform" />
          <div className="grid gap-6">
            {c.context.map((p) => (
              <p key={p} className="text-xl leading-relaxed">
                {p}
              </p>
            ))}
            <dl className="grid gap-4">
              {c.users.map(([who, what]) => (
                <div key={who} className="grid gap-1 border-t border-black/15 pt-3 sm:grid-cols-[9rem_1fr] sm:gap-6">
                  <dt className="font-medium">{who}</dt>
                  <dd className="leading-relaxed text-neutral-700">{what}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section aria-labelledby="case-blur" className="grid gap-12">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
            <Head id="case-blur" stage="Blur" eyebrow="02 · The problem" title={c.problem.heading} />
            <p className="self-end text-xl leading-relaxed">{c.problem.intro}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {c.problem.themes.map((t) => (
              <div key={t.title} className="grid content-start gap-3 border border-black/15 bg-white p-5">
                <h3 className={cn(display, "text-2xl")}>{t.title}</h3>
                <ul className="grid gap-2">
                  {t.points.map((p) => (
                    <li key={p} className="flex gap-3 leading-relaxed text-neutral-700">
                      <Bullet />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="case-research" className="grid gap-12">
          <Head id="case-research" stage="Explore" eyebrow="03 · UX research" title="What I learned before redesigning" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {c.methods.map(([m, d]) => (
              <div key={m} className="grid content-start gap-2 border-t-[3px] border-neutral-950 pt-4">
                <h3 className="text-lg font-medium">{m}</h3>
                <p className="leading-relaxed text-neutral-700">{d}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-4">
            <h3 className={cn(label, "text-neutral-600")}>
              What I found · {c.findings.length} issues, ranked by how much they block a task
            </h3>
            <Table caption="Audit findings: issue, where, standard and severity" head={["#", "Issue", "Where", "Standard", "Severity"]} rows={c.findings.map((f, i) => [pad(i + 1), ...f])} rowHeader={false} />
          </div>
          <div className="grid gap-4">
            <p className="max-w-[60ch] text-lg leading-relaxed text-neutral-700">{c.personas.note}</p>
            <div className="grid gap-4 lg:grid-cols-3">
              {c.personas.people.map((p) => (
                <article key={p.name} className="grid content-start gap-3 border border-black/15 bg-white p-6">
                  <h3 className={cn(display, "text-3xl")}>{p.name}</h3>
                  <p className={cn(label, "text-neutral-600")}>{p.use}</p>
                  <p className="leading-relaxed">
                    <strong className="font-medium">Goal: </strong>
                    {p.goal}
                  </p>
                  <p className="leading-relaxed text-neutral-700">
                    <strong className="font-medium text-neutral-950">Gets stuck when: </strong>
                    {p.stuck}
                  </p>
                  <p className="border-t border-black/15 pt-3 leading-relaxed">
                    <strong className="font-medium">Assumption to test: </strong>
                    {p.test}
                  </p>
                </article>
              ))}
            </div>
          </div>
          <div className="grid gap-6">
            <h3 className={cn(display, "text-3xl")}>Request leave, step by step</h3>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="grid content-start gap-3">
                <p className={cn(label, "text-neutral-600")}>Before · {c.journey.before.length} steps</p>
                <ol className="grid gap-2">
                  {c.journey.before.map(([step, note, stall], i) => (
                    <li key={step} className={cn("grid gap-0.5 border p-3", stall ? "border-neutral-950 bg-white" : "border-black/15 bg-white")}>
                      <span className="font-medium">
                        {i + 1}. {step}
                      </span>
                      <span className={cn("text-sm", stall ? "font-medium text-neutral-950" : "text-neutral-600")}>
                        {stall && <span aria-hidden="true" className="mr-1.5 inline-block size-2 bg-brand align-middle" />}
                        {note}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="grid content-start gap-3">
                <p className={cn(label, "text-neutral-600")}>After · {c.journey.after.length} steps</p>
                <ol className="grid gap-2">
                  {c.journey.after.map(([step, note], i) => (
                    <li key={step} className="grid gap-0.5 border border-black/15 bg-white p-3">
                      <span className="font-medium">
                        {i + 1}. {step}
                      </span>
                      <span className="text-sm text-neutral-600">{note}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <p className="text-sm text-neutral-600">A pink square and a dark outline mark the steps where people could stop or give up.</p>
          </div>
          <div className="grid gap-4">
            <h3 className={cn(display, "text-3xl")}>From findings to principles</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {c.principles.map(([name, body, from]) => (
                <div key={name} className="grid content-start gap-2 border border-black/15 bg-white p-5">
                  <p className={cn(label, "text-[11px] text-neutral-600")}>{from}</p>
                  <h4 className="text-lg font-medium">{name}</h4>
                  <p className="leading-relaxed text-neutral-700">{body}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4">
            <h3 className={cn(display, "text-3xl")}>My role and process</h3>
            <p className="text-lg leading-relaxed text-neutral-700">I led the redesign from audit to a coded prototype. [OPEN: who you worked with]</p>
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {c.process.map(([name, body], i) => (
                <li key={name} className="grid content-start gap-1 border-t-[3px] border-neutral-950 pt-4">
                  <span className={cn(label, "text-neutral-600")}>{pad(i + 1)}</span>
                  <span className="font-medium">{name}</span>
                  <span className="leading-relaxed text-neutral-700">{body}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="case-decisions" className="grid gap-10">
          <Head id="case-decisions" stage="Focus" eyebrow="04 · Key design decisions" title="Each change removes a moment of guessing" />
          <Table caption="Key design decisions: flow, before, after and why it matters" head={["Flow", "Before", "After", "Why it matters"]} rows={c.decisions} />
        </section>

        <section aria-labelledby="case-screens" className="grid gap-10">
          <Head id="case-screens" eyebrow="05 · The redesigned screens" title="Nine screens, four core flows" />
          <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {c.screens.map((s, i) => (
              <Phone key={s.title} screen={s} n={i + 1} />
            ))}
          </div>
        </section>

        <section aria-labelledby="case-a11y" className="grid gap-10">
          <Head id="case-a11y" eyebrow="06 · Accessibility" title="WCAG 2.2 AA as the minimum" />
          <ul aria-label="In numbers" className="grid gap-6 sm:grid-cols-3">
            {c.a11y.figures.map(([value, text]) => (
              <li key={value} className="grid gap-1 border-t-[3px] border-neutral-950 pt-4">
                <span className={cn(display, "text-5xl")}>{value}</span>
                <span className="text-neutral-700">{text}</span>
              </li>
            ))}
          </ul>
          <Table caption="Accessibility issues, the WCAG criterion and the fix" head={["Issue", "WCAG criterion", "Fix"]} rows={c.a11y.rows} />
        </section>

        <section aria-labelledby="case-system" className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-16">
          <div className="grid content-start gap-4">
            <h2 id="case-system" className={cn(display, "text-4xl")}>
              Design system and handoff
            </h2>
            {c.system.body.map((p) => (
              <p key={p} className="text-lg leading-relaxed text-neutral-700">
                {p}
              </p>
            ))}
          </div>
          <Table caption="Design tokens: the shadcn/ui default and Avidia's" head={["Token", "shadcn/ui default", "Avidia"]} rows={c.system.tokens} />
        </section>

        <section aria-labelledby="case-learned" className="grid gap-8 md:grid-cols-2 md:gap-16">
          <div className="grid content-start gap-4">
            <h2 id="case-learned" className={cn(display, "text-4xl")}>
              What I learned
            </h2>
            <ul className="grid gap-3">
              {c.learned.map((l) => (
                <li key={l} className="flex gap-3 text-lg leading-relaxed">
                  <Bullet />
                  {l}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid content-start gap-4">
            <h2 className={cn(display, "text-4xl")}>What I’d validate next</h2>
            <ul className="grid gap-3">
              {c.next.map((l) => (
                <li key={l} className="flex gap-3 text-lg leading-relaxed">
                  <Bullet />
                  {l}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="case-outcome" className="grid gap-8 rounded-[14px] bg-[#111111] p-8 text-white sm:p-12">
          <p className={cn(label, "text-white/70")}>Outcome</p>
          {/* [DRAFT COPY] [OPEN: Avidia] the strongest result first, or say it's a concept redesign */}
          <h2 id="case-outcome" className="max-w-[28ch] text-3xl leading-snug font-medium sm:text-4xl">
            Every screen meets WCAG 2.2 AA, every control is at least 44 px, and one shared design system covers design and code.
          </h2>
          <p className="text-white/80">[OPEN: requesting leave went from X steps to Y, and your strongest result]</p>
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
