const COLS = 4;
const ROWS = 3;

/**
 * The page's hairline grid (after slsh.studio): 4 × 3 cells of the first screen, with a small "+" at each crossing. The
 * intro's black curtain thins into exactly these lines when it opens (intro-timeline.ts). Decorative.
 */
export function HeroGrid() {
  const marks = [];
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) marks.push([c, r] as const);
  return (
    <div aria-hidden="true" data-testid="hero-grid" className="pointer-events-none absolute inset-0">
      {Array.from({ length: COLS - 1 }, (_, i) => (
        <span key={`v${i}`} className="absolute inset-y-0 w-px bg-[#e4e4e4]" style={{ left: `${((i + 1) / COLS) * 100}%` }} />
      ))}
      {Array.from({ length: ROWS - 1 }, (_, i) => (
        <span key={`h${i}`} className="absolute inset-x-0 h-px bg-[#e4e4e4]" style={{ top: `${((i + 1) / ROWS) * 100}%` }} />
      ))}
      {marks.map(([c, r]) => (
        <span
          key={`m${c}-${r}`}
          className="absolute size-3 -translate-x-1/2 -translate-y-1/2 bg-[linear-gradient(#b5b5b5,#b5b5b5)_center/100%_1px_no-repeat,linear-gradient(#b5b5b5,#b5b5b5)_center/1px_100%_no-repeat]"
          style={{ left: `${(c / COLS) * 100}%`, top: `${(r / ROWS) * 100}%` }}
        />
      ))}
    </div>
  );
}
