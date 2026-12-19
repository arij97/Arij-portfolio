"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HeroRoom } from "./hero-room";
import { SurpriseDialog } from "./surprise-dialog";

/**
 * The hero's puffy 3D KORA logo, made playable: a real button sits over the logo in the room (it follows the logo as the camera moves),
 * and a small agent, a person made of squares, beside it says you can click it. Clicking it opens the surprise popover
 * (surprise-dialog.tsx). Without WebGL there is no logo, so no button and no agent.
 * [DRAFT COPY] for the agent's words.
 */
export function HeroLogoGame({ className, ...rest }: { className?: string } & Record<`data-${string}`, string>) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);

  return (
    <>
      <HeroRoom className={className} {...rest}>
        <button
          ref={button}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-label="Open the surprise: click the logo to play a guessing game"
          style={{ left: "var(--logo-x, 50%)", top: "var(--logo-y, 50%)", width: "var(--logo-w, 0px)", height: "var(--logo-h, 0px)" }}
          className="pointer-events-auto absolute z-[5] hidden -translate-x-1/2 -translate-y-1/2 cursor-pointer group-data-[room-ready]:block focus-visible:outline-4 focus-visible:outline-offset-8 focus-visible:outline-[#ff0045]"
        />
        {/* The agent: a small person made of squares, and a tag (decorative: the button says it all) */}
        <div
          aria-hidden="true"
          data-testid="card-agent"
          style={{ left: "var(--logo-x, 50%)", top: "min(calc(var(--logo-y, 50%) + var(--logo-h, 0px) / 2 + 0.9rem), calc(100% - 5rem))" }}
          className="pointer-events-none absolute z-[5] hidden -translate-x-1/2 items-start gap-1 group-data-[room-ready]:flex"
        >
          {/* a small person made of squares: a pink head, a body, one arm up toward the logo, two legs */}
          <svg viewBox="0 0 7 10" data-testid="card-agent-person" className="mt-0.5 block h-10 w-7 shrink-0 text-foreground" shapeRendering="crispEdges">
            <rect x="2" y="0" width="3" height="3" fill="#ff0045" />
            <rect x="2" y="3" width="3" height="4" fill="currentColor" />
            <rect x="0" y="4" width="2" height="1" fill="currentColor" />
            <rect x="5" y="2" width="1" height="3" fill="currentColor" />
            <rect x="6" y="1" width="1" height="1" fill="#ff0045" />
            <rect x="2" y="7" width="1" height="3" fill="currentColor" />
            <rect x="4" y="7" width="1" height="3" fill="currentColor" />
          </svg>
          <div className="flex items-center gap-2 bg-[#ff0045] px-2.5 py-1.5 text-left whitespace-nowrap text-black">
            <span className="size-2.5 shrink-0 bg-black" />
            <span className="grid gap-0.5">
              <span className="font-mono text-[11px] font-medium tracking-[0.16em] uppercase">Game agent</span>
              <span className="text-xs leading-none">Click the logo to play</span>
            </span>
          </div>
        </div>
      </HeroRoom>
      {/* in the body, so it sits above the nav and every section (the hero is its own stacking layer) */}
      {open && createPortal(<SurpriseDialog onClose={close} />, document.body)}
    </>
  );
}
