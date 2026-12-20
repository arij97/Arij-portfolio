// The footer name's focus loop (focus-name.tsx), as pure maths: tested in focus-name-math.test.ts. Times in seconds.

/** Everything is blurred until here */
const GO = 0.6;
/** One letter after another */
const STEP = 0.09;
/** One letter getting sharp */
const SHARPEN = 0.6;
/** The sharp name starts to soften again */
export const REST = 6.5;
export const LOOP = 7.1;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (k: number) => 1 - (1 - k) ** 4;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

/** When the square has become the dot of the last i, for a name of n letters */
export const dotTime = (n: number) => GO + n * STEP + 0.5;

/** How blurred letter i is at time t: 1 = fully, 0 = sharp */
export function softness(t: number, i: number): number {
  const sharpening = 1 - easeOut(clamp((t - GO - i * STEP) / SHARPEN));
  return Math.max(sharpening, easeInOut(clamp((t - REST) / (LOOP - REST))));
}

/** The focus square: the letter it's on (2.5 = halfway from the 3rd to the 4th), how far it has become the dot, its opacity */
export function square(t: number, n: number): { at: number; toDot: number; opacity: number } {
  const end = GO + n * STEP;
  return {
    at: clamp((t - GO) / STEP, 0, n - 1),
    toDot: easeOut(clamp((t - end) / (dotTime(n) - end))),
    opacity: t >= dotTime(n) ? 0 : clamp((t - GO + 0.25) / 0.2),
  };
}

/** The pink dot: there once the square has landed, gone by the end of the loop */
export const dotOpacity = (t: number, n: number) => (t < dotTime(n) ? 0 : 1 - softness(t, 0));
