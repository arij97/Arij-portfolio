"use client";

import { askAssistant } from "@/components/assistant/ask";
import { cn } from "@/lib/utils";

/** "Ask about this project": unblurs a case study through the assistant until its page exists. */
export function AskAboutProject({ title }: { title: string }) {
  return (
    <button
      type="button"
      onClick={() => askAssistant(`Tell me about Arij's work on ${title}.`)}
      className={cn(
        "group/ask inline-flex min-h-11 items-center gap-2 font-mono text-xs tracking-[0.2em] text-neutral-950 uppercase",
        "underline-offset-4 hover:underline",
        "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950",
      )}
    >
      <span
        aria-hidden
        className="size-2 bg-brand transition-transform group-hover/ask:scale-125"
      />
      Ask about this project
      {/* Read as "Ask about this project: <title>", so the spoken name starts with the visible words (WCAG 2.5.3) */}
      <span className="sr-only">: {title}</span>
    </button>
  );
}
