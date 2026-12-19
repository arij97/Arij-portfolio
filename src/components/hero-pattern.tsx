/** The shades of clear grey a cell can be, from white to a light stone */
export const SHADES = ["#ffffff", "#f8f8f8", "#f1f1f1", "#eaeaea"] as const;

/** The one cell the focus square jumps into at the end (row, column), to become part of the pattern: empty until then */
export const SQUARE_CELL = [2, 2] as const;

/** The composition: six rows of four cells, each a shade (an index into SHADES), worked out by hand so it reads as one soft piece, not stripes */
export const COMPOSITION: number[][] = [
  [0, 1, 0, 2],
  [1, 0, 2, 1],
  [0, 2, 1, 3],
  [2, 1, 3, 2],
  [1, 3, 2, 1],
  [0, 2, 1, 3],
];

/**
 * The hero's other side: only backgrounds, the site's grid in shades of clear grey with thin lines,
 * laid across the right of the hero, strongest at the edge and dissolving toward the text. No words, no
 * shapes and no colour. One cell is marked (data-square-cell): the focus square that writes the headline
 * (hero-hopper.tsx) jumps into it at the end and stays, so the square becomes part of the pattern. It never moves, never takes the pointer and is hidden from screen readers; it
 * sits behind the thread and the words, which stay as they were. Shown from a desktop width up, where
 * there is an empty side to fill.
 */
export function HeroPattern() {
  return (
    <div
      data-testid="hero-pattern"
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-[46%] grid-cols-4 content-start overflow-hidden [mask-image:linear-gradient(to_left,black_42%,transparent_100%)] lg:grid"
    >
      {COMPOSITION.flat().map((shade, i) => {
        const isSquare = Math.floor(i / 4) === SQUARE_CELL[0] && i % 4 === SQUARE_CELL[1];
        return (
          <div key={i} data-shade={shade} data-square-cell={isSquare ? "" : undefined} style={{ backgroundColor: SHADES[shade] }} className="flex aspect-square items-center justify-center border-r border-b border-[#e6e6e6]">
          </div>
        );
      })}
    </div>
  );
}
