"use client";

import { useMemo } from "react";
import { rng } from "@/lib/rng";
import type { Area } from "./skills-data";

/** A card face: the area's skills drawn as a small constellation (decorative). */
export function Constellation({ area, seed }: { area: Area; seed: number }) {
  const pts = useMemo(() => {
    const r = rng(seed * 97 + 5);
    return area.skills.map(() => ({
      x: 18 + r() * 64,
      y: 18 + r() * 64,
      s: 1.6 + r() * 1.8,
    }));
  }, [area, seed]);
  const dust = useMemo(() => {
    const r = rng(seed * 31 + 2);
    return Array.from({ length: 16 }, () => ({
      x: 6 + r() * 88,
      y: 6 + r() * 88,
      s: 0.3 + r() * 0.6,
    }));
  }, [seed]);
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full">
      <path
        d="M0 25H100M0 50H100M0 75H100M25 0V100M50 0V100M75 0V100"
        className="wcard-grid"
      />
      <circle cx="50" cy="50" r="38" className="wcard-ring" />
      {dust.map((d, i) => (
        <circle
          key={`d${i}`}
          cx={d.x}
          cy={d.y}
          r={d.s}
          className="wcard-dust"
        />
      ))}
      <polyline
        points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
        className="wcard-line"
      />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.s} className="wcard-star" />
      ))}
    </svg>
  );
}
