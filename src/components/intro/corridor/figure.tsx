import { cn } from "@/lib/utils";

/**
 * A small human silhouette seen from behind (original drawing). Feet at the bottom of the
 * viewBox. `walking` swings the arms and legs (globals.css .walk-*); still otherwise.
 */
export function Figure({ walking, className }: { walking: boolean; className?: string }) {
  const limb = { stroke: "currentColor", strokeLinecap: "round" as const, fill: "none" };
  return (
    <svg
      data-testid="intro-figure"
      viewBox="0 0 40 100"
      aria-hidden="true"
      className={cn("overflow-visible", walking && "is-walking", className)}
    >
      {/* Legs, from the hips */}
      <g className="walk-leg-a" style={{ transformOrigin: "20px 54px" }}>
        <path d="M18 54 L16.5 76 L17 98" strokeWidth="6" {...limb} />
      </g>
      <g className="walk-leg-b" style={{ transformOrigin: "20px 54px" }}>
        <path d="M22 54 L23.5 76 L23 98" strokeWidth="6" {...limb} />
      </g>
      {/* Arms, from the shoulders */}
      <g className="walk-arm-a" style={{ transformOrigin: "11px 25px" }}>
        <path d="M11 25 L8.5 42 L9 54" strokeWidth="4.5" {...limb} />
      </g>
      <g className="walk-arm-b" style={{ transformOrigin: "29px 25px" }}>
        <path d="M29 25 L31.5 42 L31 54" strokeWidth="4.5" {...limb} />
      </g>
      {/* Torso and head */}
      <path d="M11 22 Q20 18 29 22 L27.5 56 L12.5 56 Z" fill="currentColor" />
      <rect x="17.5" y="14" width="5" height="7" rx="2" fill="currentColor" />
      <ellipse cx="20" cy="9" rx="6" ry="7" fill="currentColor" />
    </svg>
  );
}
