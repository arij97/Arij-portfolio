import type { CSSProperties } from "react";
import { LOGO_PATHS, LOGO_VIEWBOX } from "./site-logo";

/** The faces a tile turns through, in order */
export const TILE_FACES = ["square", "squares", "logo"] as const;

function Face({ kind }: { kind: (typeof TILE_FACES)[number] }) {
  switch (kind) {
    case "square":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect x="10" y="10" width="20" height="20" fill="#ff0045" />
        </svg>
      );
    case "squares":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          {[
            [7, 7],
            [22, 7],
            [7, 22],
            [22, 22],
          ].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="11" height="11" fill={i === 3 ? "#fff" : "#ff0045"} />
          ))}
        </svg>
      );
    default:
      return (
        <svg viewBox={LOGO_VIEWBOX.join(" ")} className="size-full p-[18%]">
          {LOGO_PATHS.map((d) => (
            <path key={d.slice(0, 24)} d={d} fill="#fff" />
          ))}
        </svg>
      );
  }
}

/**
 * A square tile set into a headline (after vandslab.com's hero), turning through its faces one
 * after another: a pink square, four squares, Arij's mark. Each face flips in from
 * above and out below (globals.css .morph-face); `offset` (s) puts tiles a beat apart. Decorative.
 * Stops with the hero's Pause motion (html[data-motion-paused]); reduced motion: the first face, still.
 */
export function MorphTile({ offset = 0 }: { offset?: number }) {
  return (
    <span aria-hidden="true" className="morph-tile tone-fixed relative mx-[0.08em] inline-block bg-black align-[-0.06em]">
      {TILE_FACES.map((kind, i) => (
        <span key={kind} className="morph-face absolute inset-0 grid place-items-center" style={{ "--face": i, "--offset": `${offset}s` } as CSSProperties}>
          <Face kind={kind} />
        </span>
      ))}
    </span>
  );
}
