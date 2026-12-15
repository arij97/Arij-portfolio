"use client";

import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Decode, MaskWords, TypeOnce } from "@/components/text-motion";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import {
  AVAILABILITY,
  BEHANCE,
  CLOSING,
  CV_URL,
  EMAIL,
  LINKEDIN,
} from "./contact-data";

const label = "font-mono text-xs font-medium tracking-[0.18em] uppercase";
/** On the black form card: white text is ~19:1, neutral-300 labels ~13:1, neutral-400 placeholders ~8:1 */
const formLabel =
  "font-mono text-xs font-medium tracking-[0.18em] text-neutral-300 uppercase";
const formFocus =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
/** Black on the pink section is 5.3:1. Focus ring in black so it shows on the pink. */
const focusRing =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        focusRing,
        "group/out relative inline-flex min-h-11 items-center gap-2 pb-1 text-lg font-medium sm:text-xl",
      )}
    >
      {children}
      {/* The underline draws in from the left (decorative) */}
      <span aria-hidden="true" className="draw-line absolute inset-x-0 bottom-0 h-0.5 bg-black/80" />
      <span
        aria-hidden="true"
        className="transition-transform group-hover/out:translate-x-1 group-hover/out:-translate-y-1"
      >
        ↗
      </span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** The mailto URL: spaces as %20 (not +), so every email app shows the text as written. */
export function buildMailto(fields: {
  name: string;
  email: string;
  link: string;
  message: string;
}): string {
  const name = fields.name.trim();
  const from = [name, fields.email.trim()].filter(Boolean).join(", ");
  const subject = `Let’s talk: from ${name || "your portfolio"}`;
  const lines = [fields.message.trim(), ""];
  if (fields.link.trim()) lines.push(`Link: ${fields.link.trim()}`);
  lines.push(`From: ${from || "(not given)"}`);
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Errors = Partial<Record<"email" | "message" | "consent", string>>;

/** Error on the black card: red text (5.3:1, in both themes) with a square marker,
 *  so it isn't colour alone */
function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <p
      id={id}
      className="flex items-center gap-2 text-sm font-medium text-[#ff0045]"
    >
      <span aria-hidden="true" className="size-2 shrink-0 bg-[#ff0045]" />
      {children}
    </p>
  );
}

/** Underlined field: mono label above, error below, linked for screen readers */
function Field({
  id,
  text,
  error,
  children,
}: {
  id: string;
  text: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className={formLabel}>
        {text}
      </label>
      {children}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

/** Underline is white/50 on black (≥3:1 for the field edge); invalid fields get the accent */
const input = cn(
  "min-h-11 w-full border-b border-white/50 bg-transparent pt-2 pb-2 text-lg text-white placeholder:text-neutral-400",
  "transition-colors hover:border-white focus:border-white",
  formFocus,
  "aria-[invalid=true]:border-b-2 aria-[invalid=true]:border-brand",
);

/**
 * Let's talk: the close. On the accent, it rises like a sheet as you scroll (globals.css
 * .sheet-rise). Text motion (text-motion.tsx): the statement's words slide up from a mask and a
 * a focus square (in the text colour) snaps around "focus."; the small labels decode; the email types itself out;
 * the link underlines draw in; the form's fields fade up one after another. Email (with copy), LinkedIn,
 * Behance; Download CV and availability appear once Arij provides them. On the right, a form that
 * opens the visitor's own email app with everything filled in; nothing is sent anywhere else.
 */
export function Contact({
  onOpenMail,
}: {
  onOpenMail?: (url: string) => void;
}) {
  const head = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const headFocus = useComesIntoFocus(head);
  const headIn = headFocus === "in";
  const formFocus = useComesIntoFocus(form);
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
    if (!fields.message.trim())
      next.message = "Tell me a little about what you need.";
    if (!data.get("consent"))
      next.consent = "Please tick this so you know your email app will open.";
    setErrors(next);
    const first = (["email", "message", "consent"] as const).find(
      (k) => next[k],
    );
    if (first) {
      // Take keyboard and screen-reader users to the first problem
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const url = buildMailto(fields);
    if (onOpenMail) onOpenMail(url);
    else window.location.href = url;
  };

  return (
    // Light behind the sheet (About me's colour), so its rounded top edge shows while it rises
    <div className="tone-light relative z-20 bg-neutral-100">
      <section
        id="contact"
        aria-label="Let's talk"
        data-accent=""
        className="tone-fixed sheet-rise relative scroll-mt-20 bg-[#ff0045] px-4 py-24 text-black sm:px-10 sm:py-32"
      >
        <div className="grid gap-16 lg:grid-cols-2 lg:gap-20">
          {/* Left: as before */}
          <div ref={head} data-reveal={headFocus} className="grid content-start gap-14">
            <div className="grid gap-6">
              <div className="flex flex-wrap items-center gap-4">
                <p className={label}>
                  <Decode text="Let’s talk" run={headIn} />
                </p>
                {AVAILABILITY && (
                  <p
                    className={cn(
                      label,
                      "flex items-center gap-2 border border-black/40 px-3 py-1.5",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 animate-pulse rounded-full bg-black motion-reduce:animate-none"
                    />
                    {AVAILABILITY}
                  </p>
                )}
              </div>
              {/* [DRAFT COPY] */}
              <h2 className="max-w-[14ch] font-display text-[clamp(3rem,7vw,7rem)] leading-[0.88] font-extrabold uppercase [font-stretch:75%]">
                <MaskWords text={CLOSING} />
              </h2>
            </div>

            <div className="grid gap-3">
              <p className={label}>
                <Decode text="Email" run={headIn} />
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <a
                  href={`mailto:${EMAIL}`}
                  className={cn(
                    focusRing,
                    "min-h-11 text-xl font-medium [overflow-wrap:anywhere] underline-offset-4 hover:underline sm:text-2xl",
                  )}
                >
                  <span className="sr-only">{EMAIL}</span>
                  <TypeOnce text={EMAIL} run={headIn} />
                </a>
                <button
                  type="button"
                  aria-label="Copy email address"
                  onClick={copy}
                  className={cn(
                    focusRing,
                    label,
                    "inline-flex min-h-11 items-center gap-2 border border-black px-3 transition-colors hover:bg-black hover:text-[#ff0045]",
                  )}
                >
                  <span aria-hidden="true">{copied ? "Copied ✓" : "Copy"}</span>
                </button>
                {/* Announced once when copied */}
                <span role="status" className="sr-only">
                  {copied ? "Copied" : ""}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
              <ExternalLink href={LINKEDIN}>LinkedIn</ExternalLink>
              <ExternalLink href={BEHANCE}>Behance</ExternalLink>
              {CV_URL && (
                <a
                  href={CV_URL}
                  download
                  className={cn(
                    focusRing,
                    "inline-flex min-h-11 items-center gap-2 bg-black px-5 text-lg font-medium text-[#ff0045]",
                  )}
                >
                  Download CV <span aria-hidden="true">↓</span>
                </a>
              )}
            </div>
          </div>

          {/* Right: the form, opening the visitor's own email app */}
          <form
            ref={form}
            noValidate
            onSubmit={submit}
            aria-label="Start a conversation"
            data-reveal={formFocus}
            // A black card on the pink section, so every field and placeholder passes AA
            className="dark form-reveal grid content-start gap-8 self-start rounded-sm bg-neutral-950 p-6 text-white sm:p-8 lg:p-10"
          >
            <div className="grid gap-8 sm:grid-cols-2 sm:gap-6">
              <Field id={id("name")} text="Name">
                <input
                  id={id("name")}
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  className={input}
                />
              </Field>
              <Field id={id("email")} text="Email" error={errors.email}>
                <input
                  id={id("email")}
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Your email"
                  aria-invalid={!!errors.email}
                  aria-describedby={
                    errors.email ? `${id("email")}-error` : undefined
                  }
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
                aria-describedby={
                  errors.message ? `${id("message")}-error` : undefined
                }
                className={cn(input, "resize-y")}
              />
            </Field>
            <div className="grid gap-2">
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-neutral-300">
                <input
                  name="consent"
                  type="checkbox"
                  aria-invalid={!!errors.consent}
                  aria-describedby={
                    errors.consent ? `${id("consent")}-error` : undefined
                  }
                  className={cn(
                    "mt-0.5 size-6 shrink-0 accent-black",
                    formFocus,
                  )}
                />
                I understand this opens my own email app to send the message to
                Arij.
              </label>
              {errors.consent && (
                <FieldError id={`${id("consent")}-error`}>
                  {errors.consent}
                </FieldError>
              )}
            </div>
            <button
              type="submit"
              className={cn(
                "group/go inline-flex min-h-12 w-fit items-center gap-4 rounded-full border border-white/50 py-1 pr-1 pl-6 text-sm font-medium tracking-[0.12em] text-white uppercase transition-colors hover:border-white",
                formFocus,
              )}
            >
              Start the conversation
              <span
                aria-hidden="true"
                className="grid h-10 w-12 place-items-center rounded-full bg-[#ff0045] text-lg text-black transition-transform group-hover/go:translate-x-0.5"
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
