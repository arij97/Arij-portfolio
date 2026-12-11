"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { THEME_KEY, applyTheme, initialTheme, type Theme } from "./theme";

const readSaved = () => {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
};

/**
 * Light / dark toggle: a focus square, half filled. Says what it will do ("Switch to light
 * theme"). Follows the system until the visitor picks; then remembers. Switches instantly
 * (theme changes shouldn't animate).
 */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: light)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads what the head script applied
    setTheme(initialTheme(readSaved(), mq?.matches ?? false));
    const onChange = (e: { matches: boolean }) => {
      if (readSaved()) return; // the visitor chose: keep it
      const next: Theme = e.matches ? "light" : "dark";
      applyTheme(next);
      setTheme(next);
    };
    mq?.addEventListener?.("change", onChange);
    return () => mq?.removeEventListener?.("change", onChange);
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    // Transitions off for one frame, so every colour updates at once (globals.css)
    root.classList.add("theme-switching");
    applyTheme(next);
    void root.offsetHeight;
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // storage blocked: the theme still switches for this visit
    }
    setTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className={cn(
        "group/theme flex size-11 items-center justify-center rounded-sm text-white",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        className,
      )}
    >
      <span aria-hidden="true" className="relative block size-4 overflow-hidden border-[1.5px] border-current">
        {/* Half filled: the filled half slides across when the theme changes */}
        <span
          className={cn(
            "absolute inset-y-0 w-1/2 bg-current transition-[left] duration-300 motion-reduce:transition-none",
            theme === "dark" ? "left-1/2" : "left-0",
          )}
        />
      </span>
    </button>
  );
}
