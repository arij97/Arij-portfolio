"use client";

import { useEffect, useId, useRef, useState } from "react";

/** [DRAFT COPY] The three guesses */
export const GUESSES = ["Neuroscience", "Kids", "Something else"] as const;
export type Guess = (typeof GUESSES)[number];
export type Saved = { guess: Guess; text: string };

export const STORAGE_KEY = "surprise-guess";
const MAX_TEXT = 60;

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const FOCUSABLE = 'button, [href], input, [tabindex]:not([tabindex="-1"])';

/** The guess kept on this device (every read and write is guarded: storage can be off or full) */
function read(): Saved | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Saved>;
    if (!GUESSES.includes(v.guess as Guess)) return null;
    return { guess: v.guess as Guess, text: typeof v.text === "string" ? v.text.slice(0, MAX_TEXT) : "" };
  } catch {
    return null;
  }
}
function write(v: Saved | null) {
  try {
    if (v) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* kept for this visit only */
  }
}

/**
 * The surprise popover, opened by the hero's 3D logo: a new project is on its way, and you can guess
 * what it is. Pick Neuroscience, Kids or Something else (which asks you to write it), press Submit,
 * and the popover turns into a confirmation: your guess locked in, a promise of no spoilers, and
 * Change my guess or Close. Nothing is sent anywhere: the guess is only remembered on this device, and the
 * confirmation says so, so a returning visitor sees what they guessed. A confirmation inside the popover
 * rather than a toast, because a toast vanishes and takes the moment with it. Errors are said in words
 * and focus goes to the field to fix. It's a modal dialog: focus moves to the heading, Tab stays inside,
 * Escape, Close or a click outside shuts it. [DRAFT COPY]
 */
export function SurpriseDialog({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const errorId = useId();
  const [saved, setSaved] = useState<Saved | null>(() => read());
  const [guess, setGuess] = useState<Guess | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<"" | "pick" | "write">("");

  // focus the heading of whichever state is showing (the first time too)
  const done = saved !== null;
  useEffect(() => {
    heading.current?.focus();
  }, [done]);

  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden"; // the page behind stays where it is
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !box.current) return;
      const items = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.hasAttribute("disabled"));
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === heading.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = before;
    };
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guess) {
      setError("pick");
      group.current?.querySelector<HTMLElement>("button")?.focus();
      return;
    }
    if (guess === "Something else" && !text.trim()) {
      setError("write");
      field.current?.focus();
      return;
    }
    const v: Saved = { guess, text: guess === "Something else" ? text.trim().slice(0, MAX_TEXT) : "" };
    write(v);
    setError("");
    setSaved(v);
  };

  const change = () => {
    write(null);
    setGuess(saved?.guess ?? null);
    setText(saved?.text ?? "");
    setSaved(null);
  };

  const echo = saved ? (saved.guess === "Something else" && saved.text ? `Something else: “${saved.text}”` : saved.guess) : "";

  return (
    <div
      className="tone-fixed fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/70 p-4"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="surprise-title"
        data-testid="surprise-dialog"
        className="my-auto grid w-full max-w-lg gap-6 border border-white/20 bg-[#0a0a0a] p-6 text-white sm:p-10"
      >
        {saved ? (
          <div className="grid gap-6" data-testid="surprise-done">
            <div className="grid gap-3">
              <p className={`${label} flex items-center gap-2 text-[#ff0045]`}>
                <span aria-hidden="true" className="grid size-5 place-items-center bg-[#ff0045] text-black">
                  <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
                    <path d="M2 6.5 5 9.5 10 3" />
                  </svg>
                </span>
                Guess locked in
              </p>
              <h2 id="surprise-title" ref={heading} tabIndex={-1} className="font-display text-5xl leading-[0.9] font-extrabold uppercase outline-none [font-stretch:75%] sm:text-6xl">
                Nice guess
              </h2>
            </div>
            <p role="status" className="border-l-[3px] border-[#ff0045] pl-4 text-xl leading-snug">
              You guessed: <strong className="font-semibold break-words">{echo}</strong>
            </p>
            <p className="text-lg leading-relaxed text-white/80">
              No spoilers. Come back soon and see if you were right. Your guess is remembered on this device only; nothing was sent.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 bg-[#ff0045] px-5 text-base font-medium text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={change}
                className="min-h-11 border border-white/40 px-5 text-base text-white hover:border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff0045]"
              >
                Change my guess
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-6">
            <div className="grid gap-3">
              <p className={`${label} flex items-center gap-2 text-[#ff0045]`}>
                <span aria-hidden="true" className="size-2 bg-[#ff0045]" />
                A surprise, soon
              </p>
              <h2 id="surprise-title" ref={heading} tabIndex={-1} className="font-display text-5xl leading-[0.9] font-extrabold uppercase outline-none [font-stretch:75%] sm:text-6xl">
                A new project is on its way
              </h2>
              <p className="text-lg leading-relaxed text-white/80">I’m not telling you what it is yet. Take a guess.</p>
            </div>

            <div ref={group} role="group" aria-label="Your guess" className="flex flex-wrap gap-3">
              {GUESSES.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={guess === g}
                  onClick={() => {
                    setGuess(g);
                    setError("");
                    // the field appears for "Something else": move straight into it
                    if (g === "Something else") window.setTimeout(() => field.current?.focus(), 0);
                  }}
                  className={`min-h-11 border px-5 text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff0045] ${
                    guess === g ? "border-[#ff0045] bg-[#ff0045] text-black" : "border-white/40 text-white hover:border-white"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            {guess === "Something else" && (
              <div className="grid gap-2">
                <label htmlFor={fieldId} className="text-base font-medium">
                  What do you think it is?
                </label>
                <input
                  ref={field}
                  id={fieldId}
                  value={text}
                  maxLength={MAX_TEXT}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (error === "write") setError("");
                  }}
                  aria-invalid={error === "write"}
                  aria-describedby={error === "write" ? errorId : undefined}
                  autoComplete="off"
                  placeholder="A few words"
                  className="min-h-11 border border-white/40 bg-transparent px-3 text-base text-white placeholder:text-white/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff0045]"
                />
                <p className="text-sm text-white/60">
                  {text.length} / {MAX_TEXT}
                </p>
              </div>
            )}

            {error && (
              <p id={errorId} role="alert" className="border-l-[3px] border-[#ff0045] pl-3 text-base text-white">
                {error === "pick" ? "Pick one of the guesses first." : "Write your guess in the box, then submit."}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="min-h-11 bg-[#ff0045] px-6 text-base font-medium text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Submit my guess
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 border border-white/40 px-5 text-base text-white/80 hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Close
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
