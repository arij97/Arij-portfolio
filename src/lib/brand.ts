// The two brand colours for canvas and three.js, which can't read CSS variables.
// Everywhere else use the classes: bg-brand, text-brand, bg-brand-deep (DESIGN.md).
// Same values as --accent-brand and --accent-deep in src/app/globals.css (brand.test.ts compares them).

export const PINK = "#ff0045";
export const VIOLET = "#4b0489";

/** PINK as "r, g, b", for rgba() */
export const PINK_RGB = [1, 3, 5].map((i) => parseInt(PINK.slice(i, i + 2), 16)).join(", ");
