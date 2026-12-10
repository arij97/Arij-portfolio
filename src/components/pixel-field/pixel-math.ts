// Maths for the site-wide cursor shadow trail.

/** Opacity of a trail shadow `age` ms after it appeared: 1 at birth, 0 after `life` ms. */
export function trailAlpha(age: number, life: number): number {
  return age >= life ? 0 : (1 - age / life) ** 1.5;
}
