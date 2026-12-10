"use client";

import { useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { siBehance } from "simple-icons";
import { LogoMark } from "@/components/site-logo";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { AVAILABILITY, BEHANCE, CLOSING, CV_URL, EMAIL, INTRO, LINKEDIN } from "./contact-data";

const label = "font-mono text-[11px] tracking-[0.2em] uppercase";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
const pill = cn(
  "inline-flex min-h-12 items-center gap-2.5 rounded-full px-5 text-base font-medium transition-colors",
  focusRing,
);

/** The mailto URL: spaces as %20 (not +), so every email app shows the text as written. */
export function buildMailto(fields: { name: string; email: string; link: string; message: string }): string {
  const name = fields.name.trim();
  const from = [name, fields.email.trim()].filter(Boolean).join(", ");
  const subject = `Let’s talk: from ${name || "your portfolio"}`;
  const body = [fields.message.trim(), "", fields.link.trim() ? `Link: ${fields.link.trim()}` : "", `From: ${from || "(not given)"}`]
    .filter((line, i) => line !== "" || i === 1)
    .join("\n");
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = Partial<Record<"email" | "message" | "consent", string>>;

/** Underlined field: mono label above, error below, linked for screen readers */
function Field({ id, text, error, children }: { id: string; text: string; error?: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className={cn(label, "text-neutral-400")}>
        {text}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-brand">
          {error}
        </p>
      )}
    </div>
  );
}

const input = cn(
  "w-full border-b border-white/30 bg-transparent pb-2 text-lg text-white placeholder:text-neutral-500",
  "transition-colors hover:border-white/60 focus:border-white",
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
  "aria-[invalid=true]:border-brand",
);

/**
 * Let's talk: the close, dark as in Arij's design. Left: the statement (sharpens in word by word)
 * with the four-shape mark, a short invitation, email with Copy, LinkedIn and Behance. Right: a
 * form that opens the visitor's own email app with everything filled in; nothing is sent
 * anywhere else. Rises over About me like a sheet (globals.css .sheet-rise).
 */
export function Contact({ onOpenMail }: { onOpenMail?: (url: string) => void }) {
  const head = useRef<HTMLDivElement>(null);
  const headFocus = useComesIntoFocus(head);
  const form = useRef<HTMLFormElement>(null);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the mailto link still works
    }
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const fields = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      link: String(data.get("link") ?? ""),
      message: String(data.get("message") ?? ""),
    };
    const next: Errors = {};
    if (fields.email.trim() && !EMAIL_OK.test(fields.email.trim()))
      next.email = "That email address doesn’t look right.";
    if (!fields.message.trim()) next.message = "Tell me a little about what you need.";
    if (!data.get("consent")) next.consent = "Please tick this so you know your email app will open.";
    setErrors(next);
    const first = (["email", "message", "consent"] as const).find((k) => next[k]);
    if (first) {
      // Take keyboard and screen-reader users to the first problem
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const url = buildMailto(fields);
    if (onOpenMail) onOpenMail(url);
    else window.location.href = url;
  };

  const words = CLOSING.split(" ");

  return (
    // Light behind the sheet (About me's colour), so its rounded top edge shows while it rises
    <div className="relative z-20 bg-neutral-100">
      <section
        id="contact"
        aria-label="Let's talk"
        className="sheet-rise relative scroll-mt-20 bg-neutral-950 px-4 py-24 text-white sm:px-10 sm:py-32"
      >
        <div className="grid gap-16 lg:grid-cols-2 lg:gap-20">
          {/* Left: the statement and the ways in */}
          <div className="grid content-start gap-8">
            <div ref={head} data-focus={headFocus} className="grid gap-6">
              <p className={cn(label, "flex flex-wrap items-center gap-3 text-neutral-400")}>
                <LogoMark className="h-4 w-auto fill-white" />
                Let’s talk
                {AVAILABILITY && (
                  <span className="flex items-center gap-2 border-l border-white/20 pl-3 text-white">
                    <span
                      aria-hidden="true"
                      className="size-2 animate-pulse rounded-full bg-brand motion-reduce:animate-none"
                    />
                    {AVAILABILITY}
                  </span>
                )}
              </p>
              <div className="flex items-start justify-between gap-6">
                {/* [DRAFT COPY] */}
                <h2 className="font-display text-[clamp(3rem,7vw,6.5rem)] leading-[0.88] font-extrabold uppercase [font-stretch:75%]">
                  <span className="sr-only">{CLOSING}</span>
                  <span aria-hidden="true">
                    {words.map((word, i) => (
                      <span
                        key={i}
                        className={cn("focus-word inline-block", i === words.length - 1 && "text-brand")}
                        style={{ "--i": i } as CSSProperties}
                      >
                        {word}&nbsp;
                      </span>
                    ))}
                  </span>
                </h2>
                <LogoMark className="hidden h-24 w-auto shrink-0 fill-white sm:block lg:h-28" />
              </div>
            </div>
            {/* [DRAFT COPY] */}
            <p className="max-w-[48ch] text-lg leading-relaxed text-neutral-400">{INTRO}</p>

            <div className="grid gap-3">
              <div className="flex w-fit max-w-full flex-wrap items-center gap-3 rounded-[2rem] border border-white/20 py-2 pr-2 pl-5">
                <a
                  href={`mailto:${EMAIL}`}
                  className={cn(
                    "flex min-h-11 items-center text-base font-medium [overflow-wrap:anywhere] hover:underline",
                    focusRing,
                  )}
                >
                  {EMAIL}
                </a>
                <button
                  type="button"
                  aria-label="Copy email address"
                  onClick={copy}
                  className={cn("min-h-10 rounded-full bg-brand px-4 text-sm font-medium text-black", focusRing)}
                >
                  <span aria-hidden="true">{copied ? "Copied" : "Copy"}</span>
                </button>
                <span role="status" className="sr-only">
                  {copied ? "Copied" : ""}
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={LINKEDIN}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(pill, "bg-white text-black hover:bg-neutral-200")}
                >
                  <span aria-hidden="true" className="font-bold">
                    in
                  </span>
                  LinkedIn<span className="sr-only"> (opens in a new tab)</span>
                </a>
                <a
                  href={BEHANCE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(pill, "border border-white/20 hover:border-white/60")}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-white">
                    <path d={siBehance.path} />
                  </svg>
                  Behance<span className="sr-only"> (opens in a new tab)</span>
                </a>
                {CV_URL && (
                  <a href={CV_URL} download className={cn(pill, "border border-white/20 hover:border-white/60")}>
                    Download CV <span aria-hidden="true">↓</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right: the form, opening the visitor's own email app */}
          <form
            ref={form}
            noValidate
            onSubmit={submit}
            aria-label="Start a conversation"
            className="grid content-start gap-8"
          >
            <div className="grid gap-8 sm:grid-cols-2 sm:gap-6">
              <Field id={id("name")} text="Name">
                <input id={id("name")} name="name" autoComplete="name" placeholder="Your name" className={input} />
              </Field>
              <Field id={id("email")} text="Email" error={errors.email}>
                <input
                  id={id("email")}
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Your email"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? `${id("email")}-error` : undefined}
                  className={input}
                />
              </Field>
            </div>
            <Field id={id("link")} text="Link">
              <input
                id={id("link")}
                name="link"
                type="url"
                placeholder="Figma, your current site, or a project"
                className={input}
              />
            </Field>
            <Field id={id("message")} text="Message" error={errors.message}>
              <textarea
                id={id("message")}
                name="message"
                rows={3}
                placeholder="What are you trying to bring into focus?"
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? `${id("message")}-error` : undefined}
                className={cn(input, "resize-y")}
              />
            </Field>
            <div className="grid gap-2">
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-neutral-400">
                <input
                  name="consent"
                  type="checkbox"
                  aria-invalid={!!errors.consent}
                  aria-describedby={errors.consent ? `${id("consent")}-error` : undefined}
                  className={cn("mt-0.5 size-5 shrink-0 accent-[#f0251d]", focusRing)}
                />
                I understand this opens my own email app to send the message to Arij.
              </label>
              {errors.consent && (
                <p id={`${id("consent")}-error`} className="text-sm text-brand">
                  {errors.consent}
                </p>
              )}
            </div>
            <button
              type="submit"
              className={cn(
                "group/go inline-flex min-h-12 w-fit items-center gap-4 rounded-full border border-white/40 py-1 pr-1 pl-6 text-sm font-medium tracking-[0.12em] uppercase transition-colors hover:border-white",
                focusRing,
              )}
            >
              Start the conversation
              <span
                aria-hidden="true"
                className="grid h-10 w-12 place-items-center rounded-full bg-brand text-lg text-black transition-transform group-hover/go:translate-x-0.5"
              >
                →
              </span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
