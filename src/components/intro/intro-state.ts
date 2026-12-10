"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * play     — run the full animation
 * end      — show the finished frame (already seen this visit, reduced motion, or skipped)
 * fallback — no WebGPU, reduced motion, or the scene failed to start: show the still corridor
 */
export type IntroMode = "play" | "end" | "fallback";

const KEY = "intro-seen";

export function readIntroSeen(storage: Pick<Storage, "getItem"> | null): boolean {
  try {
    return storage?.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function markIntroSeen(storage: Pick<Storage, "setItem"> | null): void {
  try {
    storage?.setItem(KEY, "1");
  } catch {
    // Storage blocked (e.g. private mode): the intro just plays again next time.
  }
}

export function pickIntroMode(opts: {
  seen: boolean;
  reducedMotion: boolean;
  gpu: boolean;
}): IntroMode {
  // Reduced motion gets the still corridor: the live scene always animates.
  if (!opts.gpu || opts.reducedMotion) return "fallback";
  if (opts.seen) return "end";
  return "play";
}

type GpuNavigator = { gpu?: { requestAdapter(): Promise<unknown> } };

/** The intro scene runs on WebGPU: true only if the browser can hand out an adapter. */
export async function hasWebGPU(nav: GpuNavigator = navigator as GpuNavigator): Promise<boolean> {
  try {
    return Boolean(await nav.gpu?.requestAdapter());
  } catch {
    return false;
  }
}

/** Even reading window.sessionStorage can throw when storage is blocked. */
function sessionStore(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Decides how the intro shows. `mode` is null on the server and first client render,
 * so server HTML and hydration match; the caller shows the name in that state.
 */
export function useIntroMode(): { mode: IntroMode | null; skip: () => void; fail: () => void } {
  const [mode, setMode] = useState<IntroMode | null>(null);

  useEffect(() => {
    let cancelled = false;
    void hasWebGPU().then((gpu) => {
      if (cancelled) return;
      const store = sessionStore();
      const next = pickIntroMode({
        seen: readIntroSeen(store),
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        gpu,
      });
      if (next === "play") markIntroSeen(store);
      setMode(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /** The scene failed to start: show the still corridor instead. */
  const fail = useCallback(() => setMode("fallback"), []);

  const skip = useCallback(() => {
    markIntroSeen(sessionStore());
    setMode((m) => (m === "play" ? "end" : m));
  }, []);

  return { mode, skip, fail };
}
