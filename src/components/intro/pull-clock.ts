// When the intro's focus pull started, for anything that should move in step with it.
// Intro starts and stops it; nothing on the page reads it today, only the tests. Null when nothing is playing.

let startedAt: number | null = null;

export const pullClock = {
  /** `now` from performance.now() */
  start(now: number) {
    startedAt = now;
  },
  stop() {
    startedAt = null;
  },
  /** Seconds since the pull started, or null when it isn't playing. */
  elapsed(now: number): number | null {
    return startedAt === null ? null : Math.max(0, (now - startedAt) / 1000);
  },
};
