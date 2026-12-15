// The hero keychain: five tags on one ring. Fronts are Arij's own words from the hero and CV;
// the backs are short facts from the CV. [DRAFT COPY] for Arij to review: every back, and the
// mark tag's front.

export type TagTone = "pink" | "white" | "black";

export type Tag = {
  /** What the tag says on its front (also the start of its button's name) */
  front: string;
  /** Front type: a big condensed word, or the hollow focus square */
  kind: "word" | "mark";
  /** What its back says, in small mono type, one line per entry */
  back: readonly string[];
  tone: TagTone;
  /** px: tag size (width × height) and how far below the ring it hangs */
  w: number;
  h: number;
  drop: number;
};

export const TAGS: readonly Tag[] = [
  { front: "Arij", kind: "word", back: ["Arij Ben Hammadi", "Design Engineer"], tone: "pink", w: 150, h: 230, drop: 30 },
  { front: "Design Engineer", kind: "word", back: ["Design · code · AI", "From first pixel", "to final build"], tone: "white", w: 120, h: 270, drop: 18 },
  { front: "AI-native", kind: "word", back: ["Claude · Cursor", "prompt to prototype"], tone: "black", w: 128, h: 200, drop: 40 },
  { front: "Focus", kind: "mark", back: ["From blur", "to focus"], tone: "white", w: 132, h: 168, drop: 26 },
  { front: "FR · EN · AR", kind: "word", back: ["Three languages", "one clear voice"], tone: "black", w: 104, h: 220, drop: 12 },
];

/** Face and ink for each tone (pink fills carry black text: 5.3:1) */
export const TONES: Record<TagTone, { face: string; ink: string; edge: string }> = {
  pink: { face: "#ff0045", ink: "#000000", edge: "#c90037" },
  white: { face: "#f4f4f2", ink: "#0a0a0a", edge: "#d4d4d0" },
  black: { face: "#111111", ink: "#f4f4f2", edge: "#2a2a2a" },
};
