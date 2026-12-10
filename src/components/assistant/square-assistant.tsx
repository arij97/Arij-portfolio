"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { LIMITS } from "@/lib/assistant/limits";
import { cn } from "@/lib/utils";

export const STARTERS = [
  "What does Arij do?",
  "What's Arij's recent work?",
  "How can I contact Arij?",
] as const;

const EMAIL = "Arij.benhammadiii@gmail.com";
const label = "font-mono text-[11px] tracking-[0.2em] uppercase";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

type Msg = { role: "user" | "assistant"; chunks: string[]; failed?: boolean };
type Problem = "not_configured" | "rate_limited" | "invalid" | "offline" | null;

/** Each streamed chunk sharpens out of blur (same animation as the intro tagline). */
const unblur = { "--intro-delay": "0s", "--intro-duration": "0.5s" } as CSSProperties;

function ProblemMessage({ problem }: { problem: Exclude<Problem, null> }) {
  const email = (
    <a href={`mailto:${EMAIL}`} className={cn("underline underline-offset-2", focusRing)}>
      {EMAIL}
    </a>
  );
  const text = {
    not_configured: <>The assistant isn&apos;t set up yet. In the meantime, you can reach Arij at {email}.</>,
    rate_limited: <>That&apos;s a lot of questions! Please try again in a few minutes, or email Arij at {email}.</>,
    invalid: <>That message couldn&apos;t be sent. Keep it under {LIMITS.maxChars} characters and try again.</>,
    offline: <>Couldn&apos;t reach the assistant. Check your connection and try again.</>,
  }[problem];
  return (
    <p role="alert" className="border border-white/20 p-3 text-sm leading-relaxed text-white/90">
      {text}
    </p>
  );
}

/**
 * The square assistant: a small square button (bottom-right) that opens a chat about Arij.
 * Shown once the visitor has scrolled past the intro. Answers stream in and sharpen from blur.
 */
export function SquareAssistant() {
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem>(null);
  const [announcement, setAnnouncement] = useState("");
  const logRef = useRef<HTMLDivElement>(null);

  // Appear after the intro (same moment as the logo and nav)
  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight * 0.6);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // Keep the newest message in view
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages]);

  const sentHistory = messages.filter((m) => !m.failed);
  const full = sentHistory.length + 2 > LIMITS.maxMessages;

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy || full) return;
    setProblem(null);
    setDraft("");
    const history = [...sentHistory.map((m) => ({ role: m.role, content: m.chunks.join("") })), { role: "user" as const, content: text }];
    setMessages((m) => [...m, { role: "user", chunks: [text] }]);
    setBusy(true);

    const fail = (p: Exclude<Problem, null>) => {
      setProblem(p);
      // Keep the visitor's question on screen, but don't send it again later
      setMessages((m) => m.map((msg, i) => (i === m.length - 1 && msg.role === "user" ? { ...msg, failed: true } : msg)));
    };

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (!res.ok || !res.body) {
        const code = res.status === 503 ? "not_configured" : res.status === 429 ? "rate_limited" : "invalid";
        fail(code);
        return;
      }
      setMessages((m) => [...m, { role: "assistant", chunks: [] }]);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        answer += chunk;
        setMessages((m) => {
          const last = m[m.length - 1];
          return [...m.slice(0, -1), { ...last, chunks: [...last.chunks, chunk] }];
        });
      }
      setAnnouncement(answer);
    } catch {
      fail("offline");
    } finally {
      setBusy(false);
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  let answerIndex = -1;

  return (
    <>
      {/* Screen readers hear each finished answer once, not every streamed chunk */}
      <div data-testid="assistant-announcer" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          aria-label="Ask about Arij"
          tabIndex={shown ? undefined : -1}
          aria-hidden={!shown && !open ? true : undefined}
          className={cn(
            "group fixed right-4 bottom-4 z-40 flex size-12 items-center justify-center border-[1.5px] border-white bg-black transition-[opacity,translate] duration-300 sm:right-6 sm:bottom-6",
            focusRing,
            shown || open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
          )}
        >
          <span aria-hidden className="size-3 bg-brand transition-transform group-hover:scale-125" />
          {/* Visible label on hover/focus for sighted mouse and keyboard users */}
          <span
            aria-hidden
            className={cn(
              label,
              "pointer-events-none absolute right-full mr-3 whitespace-nowrap bg-black px-2 py-1 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
            )}
          >
            Ask about Arij
          </span>
        </DialogTrigger>

        <DialogContent
          showCloseButton={false}
          className={cn(
            "flex max-w-none flex-col gap-0 rounded-none bg-neutral-950 p-0 text-white ring-1 ring-white/15 sm:max-w-none",
            // Phones: full screen. Wider: a panel in the bottom-right corner.
            "inset-0 h-svh w-full translate-x-0 translate-y-0",
            "sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(580px,calc(100svh-3rem))] sm:w-[400px]",
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/10 p-4">
            <div className="grid gap-1">
              <DialogTitle className="flex items-center gap-2 font-display text-xl font-extrabold uppercase [font-stretch:75%]">
                <span aria-hidden className="size-2.5 bg-brand" />
                Ask about Arij
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed text-white/60">
                An AI assistant. Answers come from Arij&apos;s CV and may not be perfect; check details with Arij.
              </DialogDescription>
            </div>
            <div className="flex items-center gap-3">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setProblem(null);
                  }}
                  disabled={busy}
                  className={cn(label, "py-1 text-white/70 hover:text-white disabled:opacity-40", focusRing)}
                >
                  New chat
                </button>
              )}
              <DialogClose className={cn(label, "py-1 text-white", focusRing)}>Close</DialogClose>
            </div>
          </div>

          <div ref={logRef} role="log" aria-label="Conversation" aria-busy={busy} className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="grid gap-3">
                <p className="text-sm text-white/70">Hi! Ask me about Arij&apos;s work, skills or experience.</p>
                <ul className="grid gap-2">
                  {STARTERS.map((q) => (
                    <li key={q}>
                      <button
                        type="button"
                        onClick={() => void ask(q)}
                        className={cn(
                          "w-full border border-white/20 px-3 py-2 text-left text-sm transition-colors hover:border-white hover:bg-white/5",
                          focusRing,
                        )}
                      >
                        {q}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {messages.map((m, i) => {
              if (m.role === "user") {
                return (
                  <p key={i} className={cn("ml-8 bg-white px-3 py-2 text-sm text-neutral-950", m.failed && "opacity-60")}>
                    <span className="sr-only">You: </span>
                    {m.chunks.join("")}
                    {m.failed && <span className="block text-xs text-neutral-600">Not sent</span>}
                  </p>
                );
              }
              answerIndex++;
              return (
                <p key={i} data-testid={`answer-${answerIndex}`} className="mr-8 text-sm leading-relaxed whitespace-pre-wrap text-white/90">
                  <span className="sr-only">Assistant: </span>
                  {m.chunks.map((c, j) => (
                    <span key={j} className="intro-blur" style={unblur}>
                      {c}
                    </span>
                  ))}
                  {busy && i === messages.length - 1 && m.chunks.length === 0 && (
                    <span className={cn(label, "text-white/50")}>Bringing it into focus…</span>
                  )}
                </p>
              );
            })}

            {busy && messages.at(-1)?.role === "user" && (
              <p className={cn(label, "text-white/50")}>Bringing it into focus…</p>
            )}
            {problem && <ProblemMessage problem={problem} />}
            {full && (
              <p className="text-sm text-white/70">
                This conversation is full. Start a new chat, or email Arij at{" "}
                <a href={`mailto:${EMAIL}`} className={cn("underline underline-offset-2", focusRing)}>
                  {EMAIL}
                </a>
                .
              </p>
            )}
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-white/10 p-3">
            <label htmlFor="assistant-input" className="sr-only">
              Your question
            </label>
            <input
              id="assistant-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={LIMITS.maxChars}
              placeholder="Ask about Arij…"
              autoComplete="off"
              disabled={full}
              className={cn(
                "min-w-0 flex-1 border border-white/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-white/40",
                "focus-visible:border-white focus-visible:outline-none",
              )}
            />
            <button
              type="submit"
              disabled={busy || full || !draft.trim()}
              className={cn(label, "bg-white px-4 text-neutral-950 disabled:opacity-40", focusRing)}
            >
              Ask
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
