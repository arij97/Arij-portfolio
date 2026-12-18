"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Decode, MaskWords, TypeOnce } from "@/components/text-motion";
import { useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { ContactNeurons } from "./contact-neurons";
import {
  AVAILABILITY,
  BEHANCE,
  CLOSING,
  CV_URL,
  FRONT_TAGS,
  TALK,
  EMAIL,
  LINKEDIN,
} from "./contact-data";

const label = "font-mono text-xs font-medium tracking-[0.18em] uppercase";
/** On the card's white back: black text is ~19:1, neutral-700 labels ~10:1, neutral-500 placeholders ~4.8:1 */
const formLabel =
  "font-mono text-xs font-medium tracking-[0.18em] text-neutral-700 uppercase";
const formFocus =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";
/** On the card's white back: a black focus ring */
const focusRing =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";
/** On the white front: black text is 19:1; a black focus ring */
const frontFocus =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";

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
      <span
        aria-hidden="true"
        className="draw-line absolute inset-x-0 bottom-0 h-0.5 bg-current"
      />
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

/** Error on the white card: black text (19:1) after a pink square marker, so it reads at any size
 *  and isn't shown by colour alone (the field's edge turns pink too) */
function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <p
      id={id}
      className="flex items-center gap-2 text-sm font-medium text-black"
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

/** Underline is black/55 on white (≥3:1 for the field edge); invalid fields get the accent */
const input = cn(
  "min-h-11 w-full border-b border-black/55 bg-transparent pt-2 pb-2 text-lg text-black placeholder:text-neutral-500",
  "transition-colors hover:border-black focus:border-black",
  formFocus,
  "aria-[invalid=true]:border-b-2 aria-[invalid=true]:border-brand",
);

/**
 * Let's talk: the close, on black. Grey squares drift slowly behind (contact-neurons.tsx, with a
 * pause button); in the middle, one white card (after wildyriftian.com's framed panel, kept plain:
 * mono corner labels, a big headline). "Start a conversation" flips it over in 3D; the back holds
 * the email (with copy), LinkedIn, Behance, and a form that opens the visitor's own email app
 * (nothing is sent anywhere else). "Back" flips it again. Focus moves to the side showing; the
 * hidden side is inert. Reduced motion: a fade instead of the flip, and still squares. No JS: both
 * sides simply show, one above the other.
 */
export function Contact({
  onOpenMail,
}: {
  onOpenMail?: (url: string) => void;
}) {
  const head = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const backHeading = useRef<HTMLHeadingElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const faces = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const headFocus = useComesIntoFocus(head);
  const headIn = headFocus === "in";
  const formFocus = useComesIntoFocus(form);
  const [ready, setReady] = useState(false); // JS is on: the card can flip
  const [motion, setMotion] = useState(false); // motion allowed: the squares drift
  const [side, setSide] = useState<"front" | "back">("front");
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const backIn = ready && side === "back"; // the email types itself out once the back shows (no JS: shown in full)

  useEffect(() => {
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setReady(true);
    setMotion(typeof window.matchMedia === "function" && !reduced);
  }, []);

  // The card is as tall as the side showing (the back, with the form, is taller): it grows or
  // shrinks as it flips
  useEffect(() => {
    if (!ready) return;
    const wrap = faces.current;
    const shown = side === "back" ? back.current : head.current;
    if (!wrap || !shown) return;
    const fit = () => {
      wrap.style.height = `${shown.offsetHeight}px`;
    };
    fit();
    const ro =
      typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    ro?.observe(shown);
    return () => ro?.disconnect();
  }, [ready, side]);

  /** Flip the card, then take focus to the side now showing */
  const flip = (to: "front" | "back") => {
    setSide(to);
    requestAnimationFrame(() =>
      (to === "back" ? backHeading.current : openButton.current)?.focus({
        preventScroll: true,
      }),
    );
  };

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
        className="tone-fixed sheet-rise relative grid min-h-svh scroll-mt-20 place-items-center overflow-hidden bg-black px-4 py-24 text-white sm:px-10 sm:py-32"
      >
        <ContactNeurons paused={paused} />

        <div className="relative z-[1] grid w-full max-w-4xl justify-items-center gap-6">
          <div
            data-flip={ready ? "on" : undefined}
            data-side={side}
            className="contact-flip relative z-[1] w-full max-w-4xl"
          >
            <div ref={faces} className="contact-faces grid gap-6">
              {/* Front: the white card (black on white, for contrast) */}
              <div
                ref={head}
                data-reveal={headFocus}
                inert={ready && side === "back"}
                className="contact-face contact-front relative grid min-h-[26rem] place-items-center rounded-[20px] border border-black/10 bg-white p-6 text-black sm:min-h-[30rem] sm:p-12"
              >
                {/* Corner labels (the first is read; the rest are decoration) [DRAFT COPY] */}
                <p
                  className={cn(
                    label,
                    "absolute top-6 left-6 sm:top-8 sm:left-8",
                  )}
                >
                  <Decode text="Let’s talk" run={headIn} />
                </p>
                <p
                  aria-hidden="true"
                  className={cn(
                    label,
                    "absolute top-6 right-6 sm:top-8 sm:right-8",
                  )}
                >
                  {FRONT_TAGS.topRight}
                </p>
                <p
                  aria-hidden="true"
                  className={cn(
                    label,
                    "absolute bottom-6 left-6 sm:bottom-8 sm:left-8",
                  )}
                >
                  {AVAILABILITY ?? FRONT_TAGS.bottomLeft}
                </p>
                <p
                  aria-hidden="true"
                  className={cn(
                    label,
                    "absolute right-6 bottom-6 sm:right-8 sm:bottom-8",
                  )}
                >
                  01 / 02
                </p>

                <div className="grid justify-items-center gap-6 py-10 text-center">
                  <h2 className="font-display text-[clamp(3.5rem,11vw,9rem)] leading-[0.85] font-extrabold uppercase [font-stretch:75%]">
                    <MaskWords text={TALK} />
                  </h2>
                  {/* [DRAFT COPY] */}
                  <p className="max-w-[30ch] text-lg font-medium sm:text-xl">
                    {CLOSING}
                  </p>
                  <button
                    ref={openButton}
                    type="button"
                    aria-expanded={ready ? side === "back" : undefined}
                    onClick={() => flip("back")}
                    hidden={!ready}
                    className={cn(
                      frontFocus,
                      "group/open mt-2 inline-flex min-h-12 items-center gap-4 rounded-full bg-black py-1 pr-1 pl-6 text-sm font-medium tracking-[0.12em] text-white uppercase",
                    )}
                  >
                    Start a conversation
                    <span
                      aria-hidden="true"
                      className="grid h-10 w-12 place-items-center rounded-full bg-white text-lg text-black transition-transform group-hover/open:translate-x-0.5"
                    >
                      →
                    </span>
                  </button>
                </div>
              </div>

              {/* Back: the ways to reach Arij, and the form */}
              <div
                ref={back}
                inert={ready && side === "front"}
                className="contact-face contact-back tone-light relative grid gap-10 rounded-[20px] border border-black/10 bg-white p-6 text-black sm:p-10"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  {/* [DRAFT COPY] */}
                  <h3
                    ref={backHeading}
                    tabIndex={-1}
                    className="font-display text-4xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] focus:outline-none sm:text-5xl"
                  >
                    Bring it into <span className="text-brand">focus</span>
                  </h3>
                  {ready && (
                    <button
                      type="button"
                      onClick={() => flip("front")}
                      className={cn(
                        label,
                        focusRing,
                        "inline-flex min-h-11 items-center gap-2 rounded-full border border-black/30 px-4 transition-colors hover:border-black",
                      )}
                    >
                      <span aria-hidden="true">←</span> Back
                    </button>
                  )}
                </div>

                <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
                  <div className="grid content-start gap-10">
                    <div className="grid gap-3">
                      <p className={cn(label, "text-neutral-700")}>
                        <Decode text="Email" run={backIn} />
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <a
                          href={`mailto:${EMAIL}`}
                          className={cn(
                            focusRing,
                            "min-h-11 text-lg font-medium [overflow-wrap:anywhere] underline-offset-4 hover:underline sm:text-[1.15rem]",
                          )}
                        >
                          <span className="sr-only">{EMAIL}</span>
                          <TypeOnce text={EMAIL} run={backIn} />
                        </a>
                        <button
                          type="button"
                          aria-label="Copy email address"
                          onClick={copy}
                          className={cn(
                            focusRing,
                            label,
                            "inline-flex min-h-11 items-center gap-2 border border-black/50 px-3 transition-colors hover:bg-black hover:text-white",
                          )}
                        >
                          <span aria-hidden="true">
                            {copied ? "Copied ✓" : "Copy"}
                          </span>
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
                            "inline-flex min-h-11 items-center gap-2 bg-[#ff0045] px-5 text-lg font-medium text-black",
                          )}
                        >
                          Download CV <span aria-hidden="true">↓</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <form
                    ref={form}
                    noValidate
                    onSubmit={submit}
                    aria-label="Start a conversation"
                    data-reveal={formFocus}
                    // On the card's black back, so every field and placeholder passes AA
                    className="form-reveal grid content-start gap-8 bg-white text-black"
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
                    <Field
                      id={id("message")}
                      text="Message"
                      error={errors.message}
                    >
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
                      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-neutral-700">
                        <input
                          name="consent"
                          type="checkbox"
                          aria-invalid={!!errors.consent}
                          aria-describedby={
                            errors.consent
                              ? `${id("consent")}-error`
                              : undefined
                          }
                          className={cn(
                            "mt-0.5 size-7 shrink-0 accent-black",
                            formFocus,
                          )}
                        />
                        I understand this opens my own email app to send the
                        message to Arij.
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
                        "group/go inline-flex min-h-12 w-fit items-center gap-4 rounded-full bg-black py-1 pr-1 pl-6 text-sm font-medium tracking-[0.12em] text-white uppercase transition-transform hover:scale-[1.02] motion-reduce:transition-none",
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
              </div>
            </div>
          </div>
          {/* Nothing moves on its own without a way to stop it */}
          {motion && (
            <button
              type="button"
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
              className={cn(
                label,
                focusRing,
                "relative z-[1] inline-flex min-h-11 items-center gap-2 rounded-full border border-white/40 px-4 text-white/80 transition-colors hover:border-white hover:text-white",
              )}
            >
              <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
              {paused ? "Play motion" : "Pause motion"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
