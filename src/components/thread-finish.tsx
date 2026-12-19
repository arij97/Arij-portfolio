"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SurpriseDialog } from "./surprise-dialog";

/**
 * The finish line: where the hero's thread ends (hero-thread.tsx puts its end point in --end-x / --end-y
 * on the hero and sets data-thread-done once it's drawn), a real button over the focus square, and
 * a small tag beside it. Pressing it opens the "next project" surprise popover (surprise-dialog.tsx), where you
 * can take a guess. It waits for you rather than opening by itself: a popup that appears on its own
 * covers the page, steals focus and is a barrier for keyboard and screen-reader users. It only shows once
 * the thread is done. [DRAFT COPY] for the tag.
 */
export function ThreadFinish() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);

  return (
    <>
      <div
        style={{ left: "var(--end-x, 50%)", top: "var(--end-y, 50%)" }}
        className="pointer-events-none absolute z-20 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-3 group-data-[thread-done]/hero:flex"
      >
        <button
          ref={button}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-label="Next project: take a guess"
          data-testid="thread-finish"
          className="pointer-events-auto size-14 cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ff0045]"
        />
        {/* the tag, beside the square (decorative: the button says it) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-14 grid gap-0.5 bg-[#0a0a0a] px-3 py-2 text-left whitespace-nowrap text-white"
        >
          <span className="font-mono text-[11px] tracking-[0.18em] text-[#ff0045] uppercase">Finish line</span>
          <span className="text-sm leading-none">Next project: take a guess</span>
        </span>
      </div>
      {/* in the body, so it sits above the nav and every section */}
      {open && createPortal(<SurpriseDialog onClose={close} />, document.body)}
    </>
  );
}
