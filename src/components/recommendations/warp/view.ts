/** What draws the track into its canvas: the WebGL 2 bend (warp.ts) or, without WebGL 2, flat cards (flat.ts) */
export interface View {
  /** Starts a frame: clears the canvas (see-through). Returns false while the canvas can't be drawn on */
  begin(): boolean;
  /** Takes card i's face, just drawn into its canvas */
  upload(i: number): void;
  /** Draws card i at x (stage px from the middle, before the bend) and scale s */
  card(i: number, x: number, s: number): void;
  /** Lets go of everything it made and every listener */
  dispose(): void;
}
