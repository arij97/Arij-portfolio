"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * play     — run the full animation
 * end      — show the finished frame (already seen this visit, reduced motion, or skipped)
 * fallback — no WebGL: show the static triangle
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
  webgl: boolean;
}): IntroMode {
  if (!opts.webgl) return "fallback";
  if (opts.seen || opts.reducedMotion) return "end";
  return "play";
}

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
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
export function useIntroMode(): { mode: IntroMode | null; skip: () => void } {
  const [mode, setMode] = useState<IntroMode | null>(null);

  useEffect(() => {
    const store = sessionStore();
    const next = pickIntroMode({
      seen: readIntroSeen(store),
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      webgl: hasWebGL(),
    });
    if (next === "play") markIntroSeen(store);
    // Deciding the mode needs browser APIs, so it must happen after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(next);
  }, []);

  const skip = useCallback(() => {
    markIntroSeen(sessionStore());
    setMode((m) => (m === "play" ? "end" : m));
  }, []);

  return { mode, skip };
}
